// The server only supplies fixed, role-specific local destinations.
(() => {
  const {role,destination}=document.currentScript.dataset;
  let returning=false;
  document.addEventListener('close',()=>{
    const account=window.MingshiV2Api?.getSessionAuth?.();
    if(returning||account?.role!==role||!account.sessionAccount)return;
    returning=true;
    // The destination revalidates the session server-side before rendering.
    location.replace(destination);
  },true);
})();
