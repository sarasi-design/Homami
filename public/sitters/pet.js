// Runs before the page paints, so the dog/cat choice from the last visit shows straight away.
try{var p=localStorage.getItem('hm-pet');if(p==='cat'||p==='dog')document.documentElement.dataset.pet=p}catch(e){}
