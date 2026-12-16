package cn.studydeck.database;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import javax.net.ssl.HttpsURLConnection;

final class ChatHttp {
    private volatile HttpsURLConnection current;
    private volatile boolean stopped;

    static String endpoint(String raw) {
        String s=raw.trim().replaceFirst("/+$","");
        try {
            URI u=new URI(s);
            if (!"https".equalsIgnoreCase(u.getScheme()) || u.getHost()==null ||
                u.getUserInfo()!=null || u.getRawQuery()!=null || u.getRawFragment()!=null ||
                u.getPort()==0 || u.getPort()>65535 || s.length()>512 ||
                !u.getRawPath().matches("(/[A-Za-z0-9_.~-]+)*") ||
                !u.normalize().equals(u)) throw new URISyntaxException(s,"address");
            if(!s.endsWith("/chat/completions"))s+="/chat/completions";
            return s;
        } catch (URISyntaxException ex) {
            throw new IllegalArgumentException("请填写 HTTPS 接口地址，地址里不要放密钥、参数或空格。");
        }
    }

    void cancel() {
        stopped=true;
        final HttpsURLConnection c=current;
        if(c!=null)new Thread(new Runnable(){public void run(){c.disconnect();}},"CancelTutor").start();
    }
    private void check() throws InterruptedIOException {
        if (stopped || Thread.currentThread().isInterrupted()) throw new InterruptedIOException();
    }

    static final class Status extends IOException {
        final int code;
        Status(int code){this.code=code;}
    }
    String post(String address,String key,String body) throws IOException {
        return post(address,key,body,false);
    }
    String post(String address,String key,String body,boolean animation) throws IOException {
        check();
        HttpsURLConnection c=(HttpsURLConnection)new URL(endpoint(address)).openConnection();
        current=c;
        try {
            check();
            c.setRequestMethod("POST");
            c.setDoOutput(true);
            c.setUseCaches(false);
            c.setInstanceFollowRedirects(false);
            c.setConnectTimeout(15000);
            c.setReadTimeout(animation?210000:90000);
            c.setRequestProperty("Content-Type","application/json; charset=utf-8");
            c.setRequestProperty("Accept","application/json");
            c.setRequestProperty("Authorization","Bearer "+key);
            byte[] payload=body.getBytes(StandardCharsets.UTF_8);
            c.setFixedLengthStreamingMode(payload.length);
            try(OutputStream out=c.getOutputStream()){check();out.write(payload);}
            int status=c.getResponseCode();
            if(status<200||status>=300)throw new Status(status);
            try(InputStream in=c.getInputStream()){
                ByteArrayOutputStream buf=new ByteArrayOutputStream();
                byte[] b=new byte[8192];
                int n;
                while((n=in.read(b))!=-1){
                    check();
                    if(buf.size()+n>1048576)throw new Status(0);
                    buf.write(b,0,n);
                }
                return buf.toString("UTF-8");
            }
        } finally {
            current=null;
            c.disconnect();
        }
    }
}
