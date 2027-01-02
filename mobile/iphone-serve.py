"""Read-only, expiring LAN preview. Only serve the study bundle, no uploads or API forwarding."""
import sys,os,io,secrets,ipaddress,socket,time,json,threading,webbrowser,contextlib
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlsplit
from html import escape

base=Path(__file__).resolve().parent
if base.name=='mobile':
    root=base.parent/'output'/'iPhone'
    sys.path.insert(0,str(base/'build'/'iphone-deps'))
else:
    root=base
    sys.path.insert(0,str(root/'lib'))
import segno

class Server(ThreadingHTTPServer):
    daemon_threads=True
    def verify_request(self,request,addr):
        return ipaddress.ip_address(addr[0]).is_private
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def do_HEAD(self):self.send_page(False)
    def do_GET(self):self.send_page(True)
    def send_page(self,write):
        path=urlsplit(self.path).path
        if self.headers.get('Host')!=host or not path.startswith(prefix):
            self.send_error(404);return
        key=path[len(prefix):] or 'index.html'
        if key not in files:self.send_error(404);return
        file=files[key]
        data=file.read_bytes()
        mime={'.html':'text/html; charset=utf-8','.webmanifest':'application/manifest+json','.js':'text/javascript; charset=utf-8','.png':'image/png','.pdf':'application/pdf','.zip':'application/zip'}[file.suffix]
        self.send_response(200)
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','private, no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('X-Frame-Options','DENY')
        self.send_header('Referrer-Policy','no-referrer')
        if key=='iphone.zip':self.send_header('Content-Disposition','attachment; filename="iPhone-Study.zip"')
        self.end_headers()
        if write:
            with contextlib.suppress(BrokenPipeError,ConnectionResetError):self.wfile.write(data)

def address():
    if len(sys.argv)>1:return sys.argv[1]
    choices=[a[4][0] for a in socket.getaddrinfo(socket.gethostname(),None,socket.AF_INET)]
    for ip in choices:
        a=ipaddress.ip_address(ip)
        if a.is_private and not a.is_loopback and not a.is_link_local:return ip
    raise RuntimeError('请先连接家庭 Wi-Fi 再重新运行。')

def create_card(url,qr):
    buf=io.BytesIO();qr.save(buf,kind='png',border=4,scale=10,dark='#0a4039',light='white')
    (root/'扫码复习.png').write_bytes(buf.getvalue())
    page='''<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>期末刷题 · 连接 iPhone</title>
<style>*{box-sizing:border-box}body{margin:0;background:#eff4f2;color:#123830;font:16px/1.65 system-ui,"Microsoft YaHei",sans-serif;display:grid;min-height:100vh;place-items:center;padding:24px}
main{display:grid;grid-template-columns:1fr 1.05fr;gap:36px;align-items:center;width:min(800px,100%);padding:40px;border-radius:28px;background:white;box-shadow:0 20px 60px #0a403910}
small{font-weight:700;color:#167765;letter-spacing:1px}h1{font-size:29px;line-height:1.4;margin:10px 0 16px}p{margin:6px 0 14px}aside{padding:12px 16px;border-radius:14px;background:#f7f1e7;color:#745020;font-size:14px}img{display:block;width:100%;height:auto}
a{color:#0a6359;overflow-wrap:anywhere}figure{margin:0;text-align:center}button{background:#116753;color:white;border:0;border-radius:12px;padding:12px 20px;font-size:16px;cursor:pointer}figcaption{font:13px/1.55 monospace}#timer{font-weight:700}
@media(max-width:620px){main{grid-template-columns:1fr;gap:12px;padding:18px}img{max-width:280px;margin:auto}}</style>
<main><figure><img src="扫码复习.png" alt="本机临时二维码"><figcaption><a href="URLHERE">URLHERE</a></figcaption></figure>
<section><small>期末刷题　/　五科版</small><h1>用 iPhone 相机扫码</h1><p>手机和电脑连同一 Wi-Fi，用 Safari 打开。电脑保持开机，启动窗口保持运行。</p>
<p>带走题库请点手机首页的「下载离线包」，解压后用 Scriptable 导入。</p>
<aside>临时地址有效期两小时。若校园网限制设备互访，请直接将同一目录的 iPhone 离线包发到手机。<div id="timer"></div></aside></section></main>
<script>function show(){let n=Math.ceil((EXPIRES-Date.now())/60000);document.getElementById('timer').textContent=n>0?'剩余 '+n+' 分钟':'已过期，请重新启动扫码版' }show();setInterval(show,20000)</script></html>'''
    (root/'扫码打开.html').write_text(page.replace('URLHERE',escape(url)).replace('EXPIRES',str(int(time.time()+7200)*1000)),encoding='utf8')

if __name__=='__main__':
    ip=address()
    if not ipaddress.ip_address(ip).is_private:raise ValueError('只支持局域网地址。')
    files={k:root/'web'/k for k in ['index.html','sw.js','app.webmanifest','apple-touch-icon.png','icon-192.png','icon-512.png']+['print/v%d.pdf'%i for i in range(1,36)]+['print/iot-all.pdf']}
    files['iphone.zip']=root/'期末刷题-iPhone离线包.zip'
    assert all(f.is_file() for f in files.values())
    try:server=Server((ip,18763),Handler)
    except OSError:server=Server((ip,0),Handler)
    with server as http:
        host=ip+':'+str(http.server_port)
        prefix='/'+secrets.token_urlsafe(16)+'/'
        url='http://'+host+prefix
        create_card(url,segno.make(url,error='m',micro=False))
        print('iPhone 预览已启动。扫码或输入',url,flush=True)
        print('请保留窗口。关闭窗口或按 Ctrl+C 停止。两小时后自动停止。',flush=True)
        if '--quiet' not in sys.argv:webbrowser.open((root/'扫码打开.html').as_uri())
        http.timeout=1
        stop=time.monotonic()+7200
        try:
            while time.monotonic()<stop:http.handle_request()
        except KeyboardInterrupt:pass
