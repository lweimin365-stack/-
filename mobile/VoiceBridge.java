package cn.studydeck.database;

import android.os.Bundle;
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
    @JavascriptInterface public int status(){return ready;}
    @JavascriptInterface public void synthesize(final int id,final String text,final double rate){
        main.post(new Runnable(){public void run(){
            if(closed)return;
            if(ready!=1||id<=0||text==null||text.length()>1000){report(id,false);return;}
            try{
                stopCurrent();
                ticket=id;
                file=File.createTempFile("lesson-",".wav",host.getCacheDir());
                speaker.setSpeechRate((float)Math.max(.86,Math.min(1.75,rate)));
                if(speaker.synthesizeToFile(text,new Bundle(),file,Integer.toString(id))!=TextToSpeech.SUCCESS)complete(Integer.toString(id),false);
            }catch(Exception e){complete(Integer.toString(id),false);}
        }});
    }
    private void complete(String token,boolean ok){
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
