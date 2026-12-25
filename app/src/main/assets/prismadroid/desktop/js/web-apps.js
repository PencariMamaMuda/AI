/* PrismaDroid — Official Web Apps. Isolated module: does not replace Browser or Android app launching. */
(function () {
  'use strict';
  var PD = window.Prisma, h = PD.h;
  var catalog = [
    ['playstore','Google Play','google-play','https://play.google.com/store'],
    ['discord','Discord','discord','https://discord.com/app'],
    ['vscode','Visual Studio Code','vscode','https://vscode.dev/'],
    ['steam','Steam','steam','https://store.steampowered.com/'],
    ['github','GitHub','github','https://github.com/'],
    ['outlook','Outlook','outlook','https://outlook.office.com/mail/'],
    ['onedrive','OneDrive','onedrive','https://onedrive.live.com/'],
    ['msforms','Microsoft Forms','msforms','https://forms.office.com/'],
    ['wordweb','Word','wordweb','https://www.office.com/launch/word'],
    ['powerpointweb','PowerPoint','powerpointweb','https://www.office.com/launch/powerpoint'],
    ['excelweb','Excel','excelweb','https://www.office.com/launch/excel'],
    ['onenoteweb','OneNote','onenoteweb','https://www.onenote.com/'],
    ['teamsweb','Microsoft Teams','teamsweb','https://teams.microsoft.com/'],
    ['gmail','Gmail','gmail','https://mail.google.com/'],
    ['gdrive','Google Drive','gdrive','https://drive.google.com/'],
    ['gforms','Google Forms','gforms','https://forms.google.com/'],
    ['gdocs','Google Docs','gdocs','https://docs.google.com/document/'],
    ['gslides','Google Slides','gslides','https://slides.google.com/'],
    ['gsheets','Google Sheets','gsheets','https://sheets.google.com/'],
    ['gkeep','Google Keep','gkeep','https://keep.google.com/'],
    ['gchat','Google Chat','gchat','https://chat.google.com/'],
    ['gta6','GTA 6','gtav','']
  ];
  function mount(win, def) {
    if (def.name === 'GTA 6') {
      win.body.appendChild(h('div', { class:'pwa-gta6-splash',
        'aria-label':'GTA 6',
        }, h('div',{class:'pwa-gta6-title',text:'Hiiiihuuuuuu 🗿'})));
      return;
    }
    var url = def.url;
    var head = h('div', { class:'pwa-head' },
      h('span',{class:'pwa-brand',text:def.name}),
      h('span',{class:'pwa-origin',text:(new URL(url)).hostname}),
      h('button',{class:'pwa-reload',type:'button',text:'Muat ulang',onclick:function(){frame.src=url;}}),
      h('button',{class:'pwa-open-official',type:'button',text:'Situs resmi ↗',onclick:function(){try{window.open(url,'_blank');}catch(e){}}}));
    var frame = h('iframe',{class:'pwa-frame',title:def.name,src:url,allow:'clipboard-read; clipboard-write; fullscreen; microphone; camera; geolocation',referrerpolicy:'strict-origin-when-cross-origin'});
    var fallback = h('div',{class:'pwa-fallback'},
      h('div',{class:'pwa-fallback-title',text:'Situs resmi tidak dapat ditampilkan di jendela ini'}),
      h('p',{text:'Sebagian layanan membatasi tampilan di dalam frame. Jika halaman kosong atau menolak dibuka, gunakan tombol di bawah untuk membuka situs resminya.'}),
      h('button',{class:'pwa-open-official',type:'button',text:'Buka situs resmi',onclick:function(){try{window.open(url,'_blank');}catch(e){}}}));
    var shell=h('div',{class:'pwa-shell'},head,frame,fallback);
    win.body.appendChild(shell);
    var timer=setTimeout(function(){fallback.classList.add('visible');},9000);
    frame.addEventListener('load',function(){clearTimeout(timer);});
    win.onClose(function(){clearTimeout(timer);frame.src='about:blank';});
  }
  catalog.forEach(function(row){
    var id=row[0], name=row[1], icon=row[2], url=row[3];
    PD.apps[id]={id:id,name:name,icon:icon,size:[1080,700],min:[420,320],multi:false,mount:function(win){mount(win,{name:name,url:url});}};
  });
  PD.officialWebApps=catalog.map(function(r){return r[0];});
})();
