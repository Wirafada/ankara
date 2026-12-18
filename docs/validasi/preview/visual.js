const prefs={mode:['sistem','terang','gelap'],aksen:['laut','pandan','kunyit','anggrek','jambu']};
for(const [key,values] of Object.entries(prefs)){
 const pick=document.querySelector('#'+key);
 const apply=value=>{
  if(key==='mode')document.documentElement.dataset.mode=value;
  else document.documentElement.style.setProperty('--aksen','var(--aksen-'+value+')');
 };
 for(const item of values)pick.add(new Option(item[0].toUpperCase()+item.slice(1),item));
 try{const saved=localStorage.getItem('ankara.'+key);if(values.includes(saved))pick.value=saved}catch{}
 apply(pick.value);
 pick.onchange=()=>{apply(pick.value);try{localStorage.setItem('ankara.'+key,pick.value)}catch{}};
}
