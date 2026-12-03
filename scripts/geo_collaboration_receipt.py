"""Hand a single verified question to a Codex collaborator and register its returned response."""
import argparse
import re
import time
from pathlib import Path
import geo_bulk_pipeline as batch


def input_packet(manifest, number, state):
    path=manifest.resolve()
    paper=batch.paper_manifest(path)
    matches=[q for q in paper["questions"] if str(q["original_number"])==number]
    batch.check(len(matches)==1, "清单中找不到唯一的已核验题号")
    version=batch.generation_version(state,paper["paper_id"],number)
    q=dict(matches[0],explanation_version=version); inputs=batch.question_model_inputs(q)
    figs=[batch.figure(path,q.get(key,[]),state) for key in ("figure_files","answer_figure_files")]
    hashes=[f.stem if f else None for f in figs]
    signature=batch.fingerprint([version,paper["source"],inputs,*hashes])
    folder=state/"papers"/paper["paper_id"]/number
    packet={"source":paper["source"],"original_number":number,"explanation_version":version,
            "required_headings":batch.section_titles(q,version),
            "related_knowledge_guidance":("点明人教版具体模块与核心考点，结合材料解释原理、规律或区位框架，可串联关联考点或辨析易混概念。" if version==3 else ""),
            "input_sha256":signature,"question":inputs,
            "figures":[{"role":role,"path":str(f.with_suffix(".png")) if f else None,
                        "webp_sha256":f.stem if f else None,"png_sha256":batch.digest(f.with_suffix(".png").read_bytes()) if f else None}
                       for role,f in zip(("题图","答案图"),figs)]}
    return folder,q,packet


def register(request, response_path, q, folder):
    response=batch.read(response_path)
    batch.check(response.get("input_sha256")==request["input_sha256"], "协作回执中的单题输入摘要与当前原题/答案/配图不符")
    agent=response.get("agent")
    batch.check(isinstance(agent,str) and re.fullmatch(r"/root(?:/[a-z0-9_]+)+",agent), "须提供实际独立协作代理路径")
    call_ref=response.get("call_ref")
    batch.check(isinstance(call_ref,str) and call_ref.strip(), "须提供本次独立单题调用的任务标记")
    text=response.get("text")
    batch.check(isinstance(text,str) and bool(text.strip()), "缺少单题协作讲评正文")
    text=text.strip().replace("\r\n","\n")
    reason=batch.explanation_error(text,q,request.get("explanation_version",2))
    batch.check(not reason, "协作讲评质检失败："+reason)
    signature=request["input_sha256"]
    result={"engine":"codex collaboration","explanation_version":request.get("explanation_version",2),"agent":agent,"call_ref":call_ref,"source":request["source"],
            "original_number":request["original_number"],"input_sha256":signature,"text_sha256":batch.digest(text.encode()),
            "source_response_sha256":batch.digest(response_path.read_bytes()),"figures":request["figures"],
            "registered":time.time(),"length":len(text),"text":text}
    for key in ["started","completed","model"]:
        if key in response:result[key]=response[key]
    file=folder/("collaboration-"+signature+".json")
    if file.is_file():
        old=batch.read(file)
        batch.check(old.get("text_sha256")==result["text_sha256"] and old.get("call_ref")==call_ref,
                    "同一输入已有不同的合格协作记录，需先核验版本")
        return file
    batch.dump(file,result);return file


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode",choices=("input","register"))
    parser.add_argument("manifest",type=Path)
    parser.add_argument("number")
    parser.add_argument("response",type=Path,nargs="?")
    parser.add_argument("--state",type=Path,default=batch.DEFAULT_STATE)
    args=parser.parse_args()
    folder,q,request=input_packet(args.manifest,args.number,args.state.resolve())
    if args.mode=="input":
        file=folder/"collaboration-input.json"
        if not file.exists() or batch.read(file).get("input_sha256") != request["input_sha256"]:
            if file.exists():
                file=folder/("collaboration-input-"+request["input_sha256"]+".json")
            batch.dump(file,request)
    else:
        if not args.response:parser.error("register 需要子代理生成的响应JSON")
        file=register(request,args.response.resolve(),q,folder)
    print(file);print(request["input_sha256"])


if __name__=="__main__":
    main()
