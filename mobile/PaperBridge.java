package cn.studydeck.database;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.print.*;
import android.webkit.JavascriptInterface;
import java.io.*;

public final class PaperBridge {
    private final StudyActivity host;
    private static final int BASE=2210;
    PaperBridge(StudyActivity host){this.host=host;}

    private String name(int volume){
        if(volume>=26)return "物联网通信技术-"+new String[]{"复习题一","复习题二","复习题三","复习题四","复习题五","复习题六","复习题七","复习题八","复习题九","标红必考题"}[volume-26]+"-背题本.pdf";
        if(volume>=22)return "计算机网络-"+new String[]{"全80题","单选40题","简答20题","分析20题"}[volume-22]+"-背题本.pdf";
        if(volume>=16)return "单片机-"+new String[]{"单选1-60","单选61-120","简答121-150","分析151-162","设计163-174","全174题"}[volume-16]+"-背题本.pdf";
        if(volume>=11)return "操作系统-"+new String[]{"2023-2024第二学期A卷","2025-2026第二学期A卷","2025-2026第二学期B卷","原有52题","计科期末复习·大二下58题"}[volume-11]+"-背题本.pdf";
        return "数据库原理-试卷"+volume+"-背题本.pdf";
    }
    private void copy(int volume,OutputStream out,CancellationSignal cancel) throws IOException {
        try(InputStream in=host.getAssets().open("print/v"+volume+".pdf")){
            byte[] bytes=new byte[32768];
            int n;
            while((n=in.read(bytes))!=-1){
                if(cancel!=null && cancel.isCanceled())return;
                out.write(bytes,0,n);
            }
        }
    }
    private void notifyResult(final String msg){
        host.runOnUiThread(new Runnable(){public void run(){
            if(host.web!=null && StudyActivity.HOME.equals(host.web.getUrl()))
                host.web.evaluateJavascript("window.paperResult("+org.json.JSONObject.quote(msg)+")",null);
        }});
    }
    @JavascriptInterface public void output(final int v,final boolean print){
        if(v<1||v>35)return;
        host.runOnUiThread(new Runnable(){public void run(){
            try{
                if(print){
                    PrintManager pm=(PrintManager)host.getSystemService(Activity.PRINT_SERVICE);
                    PrintAttributes attr=new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                        .setColorMode(PrintAttributes.COLOR_MODE_COLOR).build();
                    pm.print(name(v),new Sheet(v),attr);
                }else{
                    Intent pick=new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/pdf")
                        .addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_TITLE,name(v));
                    host.startActivityForResult(pick,BASE+v);
                }
            }catch(Exception e){notifyResult(print?"无法打开系统打印，请先导出 PDF":"无法打开保存位置");}
        }});
    }
    void result(int code,int result,final Intent intent){
        final int v=code-BASE;
        if(v<1||v>35||result!=Activity.RESULT_OK||intent==null||intent.getData()==null)return;
        new Thread(new Runnable(){public void run(){
            try{
                try(OutputStream out=host.getContentResolver().openOutputStream(intent.getData(),"wt")){copy(v,out,null);}
                notifyResult(v>10?"已导出 "+name(v):"试卷 "+v+" 已导出 PDF");
            }catch(Exception ex){notifyResult("保存失败，请重新选择位置");}
        }},"PaperExport").start();
    }
    private final class Sheet extends PrintDocumentAdapter {
        final int v;
        Sheet(int volume){v=volume;}
        public void onLayout(PrintAttributes oldAttrs,PrintAttributes newAttrs,CancellationSignal signal,
                LayoutResultCallback cb,Bundle extras){
            if(signal.isCanceled()){cb.onLayoutCancelled();return;}
            cb.onLayoutFinished(new PrintDocumentInfo.Builder(name(v))
                .setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT)
                .setPageCount(PrintDocumentInfo.PAGE_COUNT_UNKNOWN).build(),false);
        }
        public void onWrite(PageRange[] ranges,final ParcelFileDescriptor dest,
                final CancellationSignal signal,final WriteResultCallback cb){
            new Thread(new Runnable(){public void run(){
                try{
                    try(OutputStream out=new ParcelFileDescriptor.AutoCloseOutputStream(dest)){copy(v,out,signal);}
                    if(signal.isCanceled())cb.onWriteCancelled();
                    else cb.onWriteFinished(new PageRange[]{PageRange.ALL_PAGES});
                }catch(IOException e){if(signal.isCanceled())cb.onWriteCancelled();else cb.onWriteFailed("无法打开本卷 PDF");}
            }},"PaperPrint").start();
        }
    }
}
