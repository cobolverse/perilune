const paths={
ship:'M4 17h16M8 17V9l4-6 4 6v8M8 12l-5 5v3m13-8 5 5v3M10 21h4M12 9v2',
code:'M7 6l-6 6 6 6m10-12 6 6-6 6M14 3l-4 18',
grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5Q16 3 12 6v14',
down:'M5 9l7 7 7-7',expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
mute:'M3 9h4l5-5v16l-5-5H3zM17 10l5 5m0-5-5 5',
volume:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
play:'M6 4l13 8-13 8z',pause:'M6 4h4v16H6zM14 4h4v16h-4z',
reset:'M3 4v6h6M3 10a9 9 0 1 1 1 7',
cpu:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3m4 4h3m-3 6h3M9 19v3m6-3v3M2 9h3m-3 6h3',
stick:'M12 14V8m0 0a3 3 0 1 0 0-6 3 3 0 1 0 0 6M7 13H5l-3 6v2h20v-2l-3-6h-2M3 18h18',
save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',close:'M5 5l14 14M5 19L19 5',
rewind:'M11 6l-8 6 8 6zM21 6l-8 6 8 6z',
alt:'M2 20l7-13 4 7 3-5 6 11zM14 6l3-3 3 3',
vertical:'M12 2v20m-6-6 6 6 6-6M6 8l6-6 6 6',
lateral:'M2 12h20M8 6l-6 6 6 6m8-12 6 6-6 6',
burn:'M12 22C2 22 2 12 8 7c-1 6 4 4 4-5 12 10 9 20 0 20zM9 20q-1-3 3-6 4 3 3 6',
fuel:'M3 21h12M5 21V3h9v18M5 10h9m0 3h2q2 0 2 2v2q0 3 3 1V8l-4-4'}
function icon(key){
  return '<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" fill="'+(['play','pause'].includes(key)?'currentColor':'none')+'"><path d="'+paths[key]+'"/></svg>'
}
