/** Expose only the local side-effect-free schoolbook scoring function in this Node process.
 * Do not open any HTTP server or create a student, practice, submission or credential. */
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
export async function handoutScorer(){
  const target=new URL('../../src/senior-math-handouts.mjs',import.meta.url);
  target.searchParams.set('content-review','pure');
  let digest='';
  const service=registerHooks({load(url,ctx,next){
    if(url!==target.href)return next(url,ctx);
    const mod=next(url,ctx);
    if(mod.format!=='module'||mod.source===null)throw Error('Handout evaluator is not a JS module');
    const source=Buffer.from(mod.source).toString('utf8');
    if(!source.includes('function evaluateAnswer(row, answer)'))throw Error('Expected evaluator is missing');
    digest=createHash('sha256').update(source).digest('hex');
    return {...mod,source:source+'\nexport {evaluateAnswer as evaluateForContentReview};\n'};
  }});
  try{
    const {evaluateForContentReview}=await import(target.href);
    if(!digest||typeof evaluateForContentReview!=='function')throw Error('No handout evaluator observed');
    return {grade:evaluateForContentReview,digest};
  }finally{service.deregister()}
}
