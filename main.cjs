const{app,BrowserWindow}=require('electron');const path=require('path');
app.whenReady().then(()=>{const w=new BrowserWindow({width:1100,height:900});w.loadFile('index.html')});
app.on('window-all-closed',()=>app.quit());
