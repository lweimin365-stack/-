package cn.studydeck.database;

import android.content.Intent;
import android.speech.RecognizerIntent;
import android.os.Bundle;
import org.json.JSONObject;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.util.Locale;
import java.util.Set;

public final class VoiceBridge {
    private final StudyActivity host;
    private final Handler main=new Handler(Looper.getMainLooper());
    static final int SPEECH=3702;
    private int listening;
    private volatile int speaking;
    private TextToSpeech speaker;
    private volatile boolean closed;
    private volatile int ready;
    private volatile int ticket;
    private volatile String answer="";
    private volatile File file;
    VoiceBridge(StudyActivity owner){
        host=owner;
        try{speaker=new TextToSpeech(owner,new TextToSpeech.OnInitListener(){public void onInit(final int status){main.post(new Runnable(){public void run(){init(status);}});}});}
        catch(Exception ignored){ready=-1;}
    }
    private void init(int status){
        if(closed)return;
        ready=-1;
        if(status!=TextToSpeech.SUCCESS||speaker==null)return;
        try{
            Set<Voice> voices=speaker.getVoices();
            Voice best=null;
            if(voices==null)return;
            for(Voice v:voices){
                Locale loc=v.getLocale();
                if(!"zh".equals(loc.getLanguage())||v.isNetworkConnectionRequired()||v.getFeatures().contains("notInstalled"))continue;
                if(best==null||score(v)>score(best))best=v;
            }
            if(best==null||speaker.setVoice(best)!=TextToSpeech.SUCCESS)return;
            speaker.setOnUtteranceProgressListener(new UtteranceProgressListener(){
                public void onStart(String id){}
                public void onError(String id){complete(id,false);}
                public void onDone(String id){complete(id,true);}
            });
            ready=1;
        }catch(Exception ignored){ready=-1;}
    }
    private int score(Voice v){
        return ("CN".equals(v.getLocale().getCountry())?10000:0)+v.getQuality();
    }
    private void notifyPage(String method,String args){
        if(!closed&&host.web!=null&&StudyActivity.HOME.equals(host.web.getUrl()))
            host.web.evaluateJavascript("window."+method+"&&window."+method+"("+args+")",null);
    }
    // Use Android's speech input activity. The app only receives the resulting text.
    @JavascriptInterface public void listen(final int id){
        main.post(new Runnable(){public void run(){
            if(closed||id<=0||listening!=0)return;
            listening=id;
            try{
                Intent intent=new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE,"zh-CN");
                intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS,1);
                intent.putExtra(RecognizerIntent.EXTRA_PROMPT,"请说出你的问题");
                host.startActivityForResult(intent,SPEECH);
            }catch(Exception e){
                listening=0;
                notifyPage("petVoiceResult",id+",false,'系统未提供语音识别，可使用键盘听写。'");
            }
        }});
    }
    void result(int result,Intent intent){
        int id=listening;listening=0;
        if(id<=0||closed)return;
        String text="";
        if(result==android.app.Activity.RESULT_OK&&intent!=null){
            java.util.ArrayList<String> words=intent.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if(words!=null&&!words.isEmpty()&&words.get(0)!=null)text=words.get(0).trim();
        }
        String safe=JSONObject.quote(text).replace("\u2028","\\u2028").replace("\u2029","\\u2029");
        notifyPage("petVoiceResult",id+","+(!text.isEmpty())+","+safe);
    }
    @JavascriptInterface public void speak(final int id,final String text,final double speed,final double pitch){
        main.post(new Runnable(){public void run(){
            if(closed||id<=0)return;
            try{
                if(ready==1&&text!=null&&text.length()<=1000&&file==null){
                    speaking=id;
                    speaker.setSpeechRate((float)Math.max(.7,Math.min(1.5,speed)));
                    speaker.setPitch((float)Math.max(.7,Math.min(1.3,pitch)));
                    if(speaker.speak(text,TextToSpeech.QUEUE_FLUSH,new Bundle(),"pet-"+id)==TextToSpeech.SUCCESS)return;
                }
            }catch(Exception ignored){}
            speaking=0;
            notifyPage("petSpoken",id+",false");
        }});
    }
    @JavascriptInterface public void quiet(){
        main.post(new Runnable(){public void run(){
            if(!closed&&speaking>0){speaking=0;speaker.stop();}
        }});
    }
    @JavascriptInterface public int status(){return ready;}
    @JavascriptInterface public void synthesize(final int id,final String text,final double rate){
        main.post(new Runnable(){public void run(){
            if(closed)return;
            if(ready!=1||id<=0||text==null||text.length()>1000){report(id,false);return;}
            try{
                stopCurrent();
                ticket=id;
                speaker.setPitch(1f);
                file=File.createTempFile("lesson-",".wav",host.getCacheDir());
                speaker.setSpeechRate((float)Math.max(.86,Math.min(1.75,rate)));
                if(speaker.synthesizeToFile(text,new Bundle(),file,Integer.toString(id))!=TextToSpeech.SUCCESS)complete(Integer.toString(id),false);
            }catch(Exception e){complete(Integer.toString(id),false);}
        }});
    }
    private void complete(String token,boolean ok){
        final int utterance=speaking;
        if(utterance>0&&("pet-"+utterance).equals(token)){
            main.post(new Runnable(){public void run(){
                if(speaking!=utterance)return;
                speaking=0;
                notifyPage("petSpoken",utterance+","+ok);
            }});
            return;
        }
        int id=ticket;
        if(closed||id<=0||!Integer.toString(id).equals(token))return;
        File f=file;
        String encoded="";
        try{
            if(ok&&f!=null&&f.length()>44&&f.length()<4194304){
                try(FileInputStream in=new FileInputStream(f);ByteArrayOutputStream buf=new ByteArrayOutputStream()){
                    byte[] bytes=new byte[8192];int n;
                    while((n=in.read(bytes))>0)buf.write(bytes,0,n);
                    encoded=Base64.encodeToString(buf.toByteArray(),Base64.NO_WRAP);
                }
            }
        }catch(Exception ignored){}finally{if(f!=null)f.delete();}
        final String data=encoded;
        main.post(new Runnable(){public void run(){
            if(closed||ticket!=id)return;
            file=null;answer=data;report(id,!data.isEmpty());
        }});
    }
    private void report(int id,boolean ok){
        if(!closed&&host.web!=null&&StudyActivity.HOME.equals(host.web.getUrl()))
            host.web.evaluateJavascript("window.voiceReady&&window.voiceReady("+id+","+ok+")",null);
    }
    @JavascriptInterface public String read(int id){
        if(closed||id!=ticket)return "";
        String value=answer;answer="";return value;
    }
    private void stopCurrent(){
        ticket=0;answer="";
        if(speaker!=null&&file!=null)speaker.stop();
        if(file!=null){file.delete();file=null;}
    }
    @JavascriptInterface public void cancel(){main.post(new Runnable(){public void run(){if(!closed)stopCurrent();}});}
    void dispose(){
        closed=true;
        stopCurrent();
        if(speaker!=null)speaker.shutdown();
    }
}
