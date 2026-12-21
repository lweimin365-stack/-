package cn.studydeck.database;

import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import java.net.SocketTimeoutException;
import java.io.IOException;
import java.net.URI;
import java.security.KeyStore;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONObject;
import org.json.JSONArray;
import org.json.JSONException;

public final class TutorBridge {
    private static final String ALIAS="database.study.tutor.v1";
    private static final String VAULT="AndroidKeyStore";
    private final StudyActivity host;
    private final SharedPreferences prefs;
    private final ExecutorService pool=Executors.newSingleThreadExecutor();
    private volatile boolean closed;
    private ChatHttp active;
    private int job;

    TutorBridge(StudyActivity activity){
        host=activity;
        prefs=activity.getSharedPreferences("tutor",0);
    }

    @JavascriptInterface public String config(){
        try {
            return new JSONObject().put("address",prefs.getString("address",""))
                .put("model",prefs.getString("model","")).put("saved",prefs.contains("cipher")).toString();
        } catch(JSONException e) {return "{}";}
    }

    private SecretKey secret(boolean create) throws Exception {
        KeyStore store=KeyStore.getInstance(VAULT);
        store.load(null);
        if(store.containsAlias(ALIAS))return (SecretKey)store.getKey(ALIAS,null);
        if(!create)throw new IllegalStateException();
        KeyGenerator gen=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,VAULT);
        gen.init(new KeyGenParameterSpec.Builder(ALIAS,
            KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256).build());
        return gen.generateKey();
    }
    private void save(String address,String model,String key) throws Exception {
        Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.ENCRYPT_MODE,secret(true));
        c.updateAAD(address.getBytes(StandardCharsets.UTF_8));
        byte[] bytes=c.doFinal(key.getBytes(StandardCharsets.UTF_8));
        if(!prefs.edit().putString("address",address).putString("model",model)
            .putString("iv",Base64.encodeToString(c.getIV(),Base64.NO_WRAP))
            .putString("cipher",Base64.encodeToString(bytes,Base64.NO_WRAP)).commit())
            throw new IllegalStateException();
    }
    private String read(String address) throws Exception {
        if(!prefs.contains("cipher")||!address.equals(prefs.getString("address","")))
            throw new IllegalArgumentException("请为这个地址填写 API Key。");
        Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.DECRYPT_MODE,secret(false),
            new GCMParameterSpec(128,Base64.decode(prefs.getString("iv",""),Base64.NO_WRAP)));
        c.updateAAD(address.getBytes(StandardCharsets.UTF_8));
        return new String(c.doFinal(Base64.decode(prefs.getString("cipher",""),Base64.NO_WRAP)),StandardCharsets.UTF_8);
    }

    @JavascriptInterface public synchronized boolean submit(final int id,final String data,final String input){
        if(closed||active!=null||id<=0||data==null||data.length()>2600000||input==null||input.length()>2048)return false;
        job=id;
        final ChatHttp request=new ChatHttp();
        active=request;
        pool.execute(new Runnable(){public void run(){
            try {
                String reply=execute(request,new JSONObject(data),input.trim());
                finish(id,request,true,reply);
            } catch(ChatHttp.Status ex) { finish(id,request,false,describe(ex.code)); }
              catch(SocketTimeoutException ex){finish(id,request,false,"等待超时。请检查网络，或换一个响应更快的模型。");}
              catch(javax.net.ssl.SSLException ex){finish(id,request,false,"无法建立安全连接，请检查 HTTPS 地址与证书。");}
              catch(IOException ex){finish(id,request,false,"连接失败，请检查网络和 API 地址。");}
              catch(JSONException ex){finish(id,request,false,"返回格式不符，请确认服务支持 Chat Completions。");}
              catch(ConfigError ex){finish(id,request,false,ex.getMessage());}
              catch(Exception ex){finish(id,request,false,"手机密钥库不可用，请重新填写密钥并保存。");}
        }});
        return true;
    }

    private static class ConfigError extends Exception {
        ConfigError(String message){super(message);}
    }
    private String execute(ChatHttp req,JSONObject cmd,String key) throws Exception {
        String op=cmd.getString("op");
        if(op.equals("forget")){
            if(!prefs.edit().clear().commit())throw new IllegalStateException();
            KeyStore store=KeyStore.getInstance(VAULT);
            store.load(null);
            if(store.containsAlias(ALIAS))store.deleteEntry(ALIAS);
            return "已删除本机的 API 设置。";
        }
        boolean ask=op.equals("ask");
        if(!ask&&!op.equals("test")&&!op.equals("save"))throw new ConfigError("不支持该操作。");
        String address;
        try{address=ChatHttp.endpoint(ask?prefs.getString("address",""):cmd.optString("address",""));}
        catch(IllegalArgumentException ex){throw new ConfigError("请输入 HTTPS 接口地址，不要包含密钥或查询参数。");}
        String model=(ask?prefs.getString("model",""):cmd.optString("model","")).trim();
        if(model.isEmpty()||model.length()>160||model.matches(".*\\s.*"))throw new ConfigError("请填写服务商提供的模型 ID。");
        if(ask||key.isEmpty()){
            if(!address.equals(prefs.getString("address",""))||!prefs.contains("cipher"))
                throw new ConfigError("请为这个地址填写 API Key。");
            key=read(address);
        }
        if(!key.matches("[!-~]{1,2048}"))throw new ConfigError("请检查 API Key 是否含有空格或换行。");
        if(op.equals("save")){
            save(address,model,key);
            return "设置已保存";
        }
        JSONArray messages=new JSONArray();
        if(ask){
            JSONArray in=cmd.getJSONArray("messages");
            if(in.length()<2||in.length()>12||in.length()%2!=0)throw new ConfigError("对话过长，请清空本次对话后重新提问。");
            for(int i=0;i<in.length();i++){
                String role=i==0?"system":(i%2==1?"user":"assistant");
                Object part=in.getJSONObject(i).get("content");
                if(part instanceof JSONArray && i==1 && in.length()==2 && cmd.optBoolean("vision",false)){
                    JSONArray fields=(JSONArray)part;
                    if(fields.length()!=2||!"text".equals(fields.getJSONObject(0).getString("type"))||
                       !"image_url".equals(fields.getJSONObject(1).getString("type"))||
                       !fields.getJSONObject(1).getJSONObject("image_url").getString("url").startsWith("data:image/jpeg;base64,"))
                        throw new ConfigError("图片格式无效。");
                }else if(!(part instanceof String))throw new ConfigError("内容格式无效。");
                messages.put(new JSONObject().put("role",role).put("content",part));
            }
        }else messages.put(new JSONObject().put("role","user").put("content","请只回复 OK"));
        JSONObject body=new JSONObject().put("model",model).put("messages",messages).put("stream",false);
        if("api.deepseek.com".equalsIgnoreCase(new URI(address).getHost()) && model.startsWith("deepseek-v4-")){
            body.put("thinking",new JSONObject().put("type","disabled"));
        }
        boolean animation=ask&&cmd.optBoolean("animation",false);
        String response=req.post(address,key,body.toString(),animation);
        JSONObject item=new JSONObject(response).getJSONArray("choices").getJSONObject(0);
        JSONObject msg=item.getJSONObject("message");
        String text=msg.isNull("content")?"":msg.optString("content","").trim();
        if(text.isEmpty())throw new ConfigError("模型没有返回正文，请检查所选模型或重试。");
        if(!ask)return "连接成功。请保存设置后提问。";
        if(animation){
            if(text.length()>150000||"length".equals(item.optString("finish_reason")))throw new ConfigError("分镜回复超出长度上限，请缩小讲解范围。");
            return text.replace(key,"[已隐藏]");
        }
        if(text.length()>20000)text=text.substring(0,20000)+"\n\n内容较长，可追问未讲完的部分。";
        else if("length".equals(item.optString("finish_reason")))text+="\n\n回答达到长度上限，可以追问“继续”。";
        return text.replace(key,"[已隐藏]");
    }
    private String describe(int code){
        if(code==0)return "回复过长，请缩小问题范围。";
        if(code==401||code==403)return "密钥无效或无模型权限，请检查 API 设置。";
        if(code==402)return "服务商提示余额不足，请检查 API 账户。";
        if(code==429)return "调用过于频繁或额度不足，请稍后再试。";
        if(code==404||code==400||code==422)return "请求未被接受，请核对模型 ID 和 Chat Completions 地址。";
        if(code>=300&&code<400)return "接口发生重定向，请直接填写服务商的最终 HTTPS 地址。";
        return "接口暂不可用（HTTP "+code+"），请稍后再试。";
    }
    private void finish(final int id,final ChatHttp req,final boolean ok,final String answer){
        if(closed)return;
        host.runOnUiThread(new Runnable(){public void run(){
            synchronized(TutorBridge.this){
                if(closed||active!=req||job!=id)return;
                active=null;
            }
            if(host.web==null||!StudyActivity.HOME.equals(host.web.getUrl()))return;
            String safe=JSONObject.quote(answer).replace("\u2028","\\u2028").replace("\u2029","\\u2029");
            host.web.evaluateJavascript("window.tutorDone && window.tutorDone("+id+","+ok+","+safe+")",null);
        }});
    }
    @JavascriptInterface public synchronized void cancel(int id){
        if(id==job&&active!=null){active.cancel();active=null;}
    }
    synchronized void dispose(){closed=true;cancel(job);pool.shutdownNow();}
}
