package cn.studydeck.database;

import android.app.Activity;
import android.content.Intent;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import java.io.*;
import org.json.*;

public final class LabBridge {
    static final int SAVE=1763;
    private final StudyActivity host;
    private JSONObject scripts;
    private volatile byte[] pending;
    LabBridge(StudyActivity a){host=a;}

    // Only bundled scripts are accepted. Each experiment starts from an empty in-memory database.
    @JavascriptInterface public String run(String id){
        try{
            if(scripts==null){
                try(InputStream in=host.getAssets().open("lab-sql.json")){
                    ByteArrayOutputStream buf=new ByteArrayOutputStream();
                    byte[] chunk=new byte[8192];int len;
                    while((len=in.read(chunk))>0)buf.write(chunk,0,len);
                    scripts=new JSONObject(buf.toString("UTF-8"));
                }
            }
            JSONObject script=scripts.getJSONObject(id);
            JSONArray tables=new JSONArray();
            try(SQLiteDatabase db=SQLiteDatabase.create(null)){
                db.setForeignKeyConstraintsEnabled(true);
                JSONArray init=script.getJSONArray("init"),seq=script.getJSONArray("seq");
                for(int i=0;i<init.length();i++)db.execSQL(init.getString(i));
                for(int i=0;i<seq.length();i++){
                    JSONArray step=seq.getJSONArray(i);
                    String change=step.getString(0);
                    if(!change.isEmpty())db.execSQL(change);
                    try(Cursor cur=db.rawQuery(step.getString(1),null)){
                        JSONArray table=new JSONArray();
                        table.put(new JSONArray(cur.getColumnNames()));
                        while(cur.moveToNext()){
                            JSONArray row=new JSONArray();
                            for(int j=0;j<cur.getColumnCount();j++)row.put(cur.isNull(j)?"NULL":cur.getString(j));
                            table.put(row);
                        }
                        tables.put(table);
                    }
                }
            }
            return tables.toString();
        }catch(Exception ignored){return "";}
    }


    @JavascriptInterface public String grades(String json,int threshold,boolean having,boolean inclusive){
        if(json==null||json.length()>64||threshold<0||threshold>100)return "";
        try(SQLiteDatabase db=SQLiteDatabase.create(null)){
            JSONArray scores=new JSONArray(json);
            if(scores.length()!=4)return "";
            db.execSQL("CREATE TABLE 成绩(姓名 TEXT, 班级 TEXT, 分数 INTEGER)");
            String[] names={"小雨","小林","阿宁","小周"};
            for(int i=0;i<4;i++){
                int value=scores.getInt(i);
                if(value<0||value>100)return "";
                db.execSQL("INSERT INTO 成绩 VALUES(?,?,?)",new Object[]{names[i],i<2?"一班":"二班",value});
            }
            String condition=(inclusive?">=":">")+"CAST(? AS INTEGER)";
            String sql="SELECT 班级, COUNT(*), AVG(分数) FROM 成绩 "+
                (having?"GROUP BY 班级 HAVING AVG(分数)":"WHERE 分数")+condition+
                (having?"":" GROUP BY 班级")+" ORDER BY 班级";
            JSONArray rows=new JSONArray();
            try(Cursor cur=db.rawQuery(sql,new String[]{String.valueOf(threshold)})){
                while(cur.moveToNext()){
                    rows.put(new JSONArray().put(cur.getString(0)).put(cur.getString(1)).put(String.valueOf(cur.getDouble(2))));
                }
            }
            return rows.toString();
        }catch(Exception ignored){return "";}
    }

    @JavascriptInterface public boolean exportVideo(String data){return saveFile(data,false,false);}
    @JavascriptInterface public boolean exportDeck(String data){return saveFile(data,true,false);}
    @JavascriptInterface public boolean exportNotes(String text){
        if(text==null||text.length()>5000000)return false;
        return saveFile(Base64.encodeToString(("\uFEFF"+text).getBytes(java.nio.charset.StandardCharsets.UTF_8),Base64.NO_WRAP),false,true);
    }
    private synchronized boolean saveFile(String data,final boolean deck,final boolean notes){
        if(pending!=null||data==null||data.length()>24000000)return false;
        try{
            byte[] bytes=Base64.decode(data,Base64.DEFAULT);
            if(!notes&&bytes.length<128)return false;
            if(deck){
                if(bytes[0]!=0x50||bytes[1]!=0x4b||bytes[2]!=3||bytes[3]!=4)return false;
            }else if(!notes&&(bytes[0]!=0x1a||bytes[1]!=0x45||bytes[2]!=(byte)0xdf||bytes[3]!=(byte)0xa3))return false;
            pending=bytes;
            host.runOnUiThread(new Runnable(){public void run(){
                try{
                    Intent it=new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    it.setType(notes?"text/plain":deck?"application/vnd.openxmlformats-officedocument.presentationml.presentation":"video/webm");
                    it.addCategory(Intent.CATEGORY_OPENABLE);
                    it.putExtra(Intent.EXTRA_TITLE,(notes?"期末复习资料-":deck?"期末课件-":"期末视频-")+System.currentTimeMillis()+(notes?".txt":deck?".pptx":".webm"));
                    host.startActivityForResult(it,SAVE);
                }catch(Exception error){pending=null;report(0);}
            }});
            return true;
        }catch(Exception e){return false;}
    }
    void finishSave(int result,final Intent data){
        final byte[] bytes=pending;pending=null;
        if(result!=Activity.RESULT_OK||data==null||data.getData()==null){report(2);return;}
        if(bytes==null){report(0);return;}
        new Thread(new Runnable(){public void run(){
            try{
                try(OutputStream out=host.getContentResolver().openOutputStream(data.getData(),"wt")){
                    out.write(bytes);
                }
                report(1);
            }catch(Exception error){report(0);}
        }},"LabExport").start();
    }
    private void report(final int state){
        host.runOnUiThread(new Runnable(){public void run(){
            if(host.web!=null && StudyActivity.HOME.equals(host.web.getUrl()))
                host.web.evaluateJavascript("window.labExported && window.labExported("+state+")",null);
        }});
    }
}
