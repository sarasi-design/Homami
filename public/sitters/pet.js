// Runs before the page paints, so the right version shows straight away: the dog/cat choice from the last visit,
// or, on a first visit, cat (the dark theme) when the visitor's system is set to dark mode, otherwise dog.
try{var p=localStorage.getItem('hm-pet');if(p!=='cat'&&p!=='dog')p=matchMedia('(prefers-color-scheme: dark)').matches?'cat':'dog';document.documentElement.dataset.pet=p}catch(e){try{if(matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.dataset.pet='cat'}catch(e2){}}
