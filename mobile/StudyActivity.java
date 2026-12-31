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
    private static final int PICK_STUDY=3701;
    private ValueCallback<android.net.Uri[]> selection;
    private void finishSelection(android.net.Uri[] files){
        ValueCallback<android.net.Uri[]> cb=selection;
        selection=null;
        if(cb!=null)cb.onReceiveValue(files);
    }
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
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView view,ValueCallback<android.net.Uri[]> cb,FileChooserParams params){
                if(!HOME.equals(view.getUrl()))return false;
                finishSelection(null);
                selection=cb;
                android.content.Intent pick=new android.content.Intent(android.content.Intent.ACTION_OPEN_DOCUMENT);
                pick.addCategory(android.content.Intent.CATEGORY_OPENABLE);
                pick.setType("*/*");
                pick.putExtra(android.content.Intent.EXTRA_ALLOW_MULTIPLE,true);
                try{startActivityForResult(pick,PICK_STUDY);}
                catch(Exception e){finishSelection(null);}
                return true;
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
        if(code==VoiceBridge.SPEECH && voice!=null){voice.result(result,intent);return;}
        if(code==PICK_STUDY){
            java.util.ArrayList<android.net.Uri> files=new java.util.ArrayList<>();
            if(result==RESULT_OK && intent!=null){
                android.content.ClipData items=intent.getClipData();
                for(int i=0;i<(items==null?1:Math.min(items.getItemCount(),20));i++){
                    android.net.Uri u=items==null?intent.getData():items.getItemAt(i).getUri();
                    if(u!=null && "content".equals(u.getScheme()) &&
                       !getPackageName().equals(u.getAuthority()))files.add(u);
                }
            }
            finishSelection(files.isEmpty()?null:files.toArray(new android.net.Uri[0]));
            return;
        }
        if(paper!=null)paper.result(code,result,intent);
        if(code==LabBridge.SAVE && lab!=null)lab.finishSave(result,intent);
    }
    @Override public void onDestroy(){
        finishSelection(null);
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
