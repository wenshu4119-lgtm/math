// Pilot-only local formula rendering, scoped to text nodes and plain delimiters.
(()=>{
  let pending;
  function ready(){
    if(window.katex)return Promise.resolve();
    return pending ||= new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='/public/vendor/katex-0.19.1/katex.min.js';
      script.onload=resolve;
      script.onerror=()=>{pending=null;reject(new Error('无法加载公式排版'))};
      document.head.append(script);
    });
  }
  const pattern=/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\((.+?)\\\)|(?<!\\)\$([^$\n]+?)(?<!\\)\$/g;
  window.renderMathInElement=(root,options={})=>{
    if(!root||!root.textContent?.match(pattern))return;
    return ready().then(()=>{
      const tree=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
      const nodes=[];
      while(tree.nextNode())if(!tree.currentNode.parentElement?.closest('textarea,input,code,pre,script,style,.katex,.katex-display,[contenteditable=true]'))nodes.push(tree.currentNode);
      for(const node of nodes){
        const str=node.data,parts=[];let start=0;
        for(const m of str.matchAll(pattern)){
          const out=document.createElement('span');
          window.katex.render(m[1]??m[2]??m[3]??m[4],out,{displayMode:!!(m[1]||m[2]),throwOnError:false,trust:false,strict:'ignore',maxExpand:1000});
          parts.push(str.slice(start,m.index),out);
          start=m.index+m[0].length;
        }
        if(start)node.replaceWith(...parts,str.slice(start));
      }
    }).catch(()=>{ /* Keep the original text. */ });
  };
})();
