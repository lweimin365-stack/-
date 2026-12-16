package cn.studydeck.database;

import android.app.Activity;
import android.os.Bundle;
import android.os.Build;
import android.graphics.Color;
import android.view.View;
import android.view.WindowInsets;
import android.widget.FrameLayout;
import android.webkit.*;
import java.io.*;
import java.util.Collections;

public final class StudyActivity extends Activity {
    static final String HOME = "https://appassets.androidplatform.net/assets/index.html";
    WebView web;
    private TutorBridge tutor;
    private LabBridge lab;
    private VoiceBridge voice;
    private PaperBridge paper;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        final FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(Color.rgb(244,246,243));
        if (Build.VERSION.SDK_INT >= 35) {
            frame.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener(){
                public WindowInsets onApplyWindowInsets(View v, WindowInsets insets) {
                    android.graphics.Insets space=insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                    v.setPadding(space.left,space.top,space.right,space.bottom);
                    return insets;
                }
            });
        }
        web=new WebView(this);
        frame.addView(web,new FrameLayout.LayoutParams(-1,-1));
        setContentView(frame);
        WebSettings prefs=web.getSettings();
        prefs.setJavaScriptEnabled(true);
        prefs.setDomStorageEnabled(true);
        prefs.setAllowContentAccess(false);
        prefs.setAllowFileAccess(false);
        prefs.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        prefs.setJavaScriptCanOpenWindowsAutomatically(false);
        prefs.setSupportZoom(true);
        prefs.setBuiltInZoomControls(true);
        prefs.setDisplayZoomControls(false);
        prefs.setTextZoom(100);
        if (Build.VERSION.SDK_INT>=29 && Build.VERSION.SDK_INT<33) prefs.setForceDark(WebSettings.FORCE_DARK_OFF);
        web.setBackgroundColor(Color.rgb(244,246,243));
        web.setSaveEnabled(false);
        tutor=new TutorBridge(this);
        web.addJavascriptInterface(tutor,"StudyTutor");
        paper=new PaperBridge(this);
        web.addJavascriptInterface(paper,"StudyPaper");
        voice=new VoiceBridge(this);
        web.addJavascriptInterface(voice,"StudyVoice");
        lab=new LabBridge(this);
        web.addJavascriptInterface(lab,"StudyLab");
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req){return !req.isForMainFrame() || !HOME.equals(req.getUrl().toString());}
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url){return !HOME.equals(url);}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req){
                if(req.isForMainFrame() && HOME.equals(req.getUrl().toString())){
                    try{
                        return new WebResourceResponse("text/html","UTF-8",200,"OK",Collections.singletonMap("Cache-Control","no-store"),getAssets().open("index.html"));
                    }catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",null,new ByteArrayInputStream(new byte[0]));
            }
        });
        web.loadUrl(HOME);
    }
    @Override public void onBackPressed(){
        web.evaluateJavascript("window.goBack ? window.goBack() : false",new ValueCallback<String>(){
            public void onReceiveValue(String val){if(!"true".equals(val))finish();}
        });
    }
    @Override protected void onActivityResult(int code,int result,android.content.Intent intent){
        super.onActivityResult(code,result,intent);
        if(paper!=null)paper.result(code,result,intent);
        if(code==LabBridge.SAVE && lab!=null)lab.finishSave(result,intent);
    }
    @Override public void onDestroy(){
        if(tutor!=null)tutor.dispose();
        if(voice!=null)voice.dispose();
        if(web!=null){
            web.removeJavascriptInterface("StudyTutor");
            web.removeJavascriptInterface("StudyLab");
            web.removeJavascriptInterface("StudyVoice");
            web.removeJavascriptInterface("StudyPaper");
            web.destroy();
            web=null;
        }
        super.onDestroy();
    }
}
