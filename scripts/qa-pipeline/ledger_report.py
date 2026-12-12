NAMES={'referenceOnly':'答案仅指向解析','missingStem':'题干为空','missingAnswer':'缺答案','emptyOption':'选项内容缺失','missingAnalysis':'解析为空','shortAnalysis':'解析不足 20 字','shortChoice':'选择题少于四项','figureCue':'图示线索待核','KaTeX':'显式公式错误','inferredKaTeX':'文字中疑似残缺公式','unbalancedDollar':'未配对公式分隔符','wideOperator':'全角运算符','garbled':'疑似乱码','multipleBlanksScalar':'疑似多空单值','multiAsSingle':'多选题型待核','answerContainsSolution':'答案夹入整段解析','choiceNonLetter':'选择题答案格式待核','choiceGradeMismatch':'选项等价性待核','answerOutsideOptions':'答案超出选项数','shortSeven':'七选五独立选项不足','incompletePanels':'四栏结构不完整'}
def markdown(p,aliases):
    s=p['summary'];m=p['main'];h=p['handouts'];a=p['assets'];c=p['coverage']
    out=['# 题库与讲义查缺补漏台账','',f"更新于 {p['updated']}（北京时间） · KaTeX {m['version']} · 双库内容巡检",'',
         '## 进度','',f"已验收 **{s['batches'].get('done',0)}** 批。主库现有 **{s['mainRows']:,}** 题，累计更新 **{s['modified']:,}** 题次，涉及 **{s['uniqueModified']:,}** 道原题，新增 **{s['added']:,}** 题。另核修扩展内容 **{s['supplemental']}** 项。讲义精修 **{s['sources']:,}** 道源题，共 **{s['records']:,}** 条双版记录，还余 **{s['remaining']:,}** 道。",'',
         "每批提交前检查字段、公式、图形、引用及重复执行结果，提交后逐条核对线上 D1。公开接口只抽查可读取的题。受限讲义核对学生视图和访问权限。批改测试使用回读字段及与线上核对过的客户端代码，在本地执行，不提交学生答案。",'',
         '| 批次 | 范围 | 状态 | 更新 | 新增 | 讲义源题 | 验收时间 |','|---|---|---|---:|---:|---:|---|']
    for r in p['batches']:
        if r['status']!='pending':out.append(f"| {r['id']} | {r['description']} | {r['status']} | {r.get('modified','—')} | {r.get('added','—')} | {r.get('sources','—')} | {r.get('completed',r.get('claimed','—'))} |")
    if not any(r['status']!='pending' for r in p['batches']):out.append('| — | 已完成双库只读扫描 | 待领取 | — | — | — | — |')
    out+=['','## 全量体检','',f"首轮主库 {m['rows']:,} 题，{len(c['cards']):,} 张卡片。隔离区 {len(p['quarantine'])} 题保留原状态。讲义库 {len(p['lectures'])} 讲，{h['rows']//2:,} 道源题，{h['rows']:,} 条记录。6 道样板单列保护。",
          '',f"讲义每对抽取教师版计 {a['perSource']:,} 次图片引用，双版共 {a['recordReferences']:,} 次。资产映射 {a['mappings']:,} 条，失配 {len(a['missing'])} 条。按来源与题序配对，{len(p['pairedDifferences'])} 对的原始字段有差异，逐版保留。",'',
          f"主库显式公式 {sum(m['stats'].values()):,} 处。双版讲义含结构化公式 {h['stats']['runs']:,} 处。另将普通文字中的潜在公式独立筛查，省略号、文本截断和前端补全逻辑都可能影响结果。下表按题目记录去重，同一题可命中多项。",'',
          '| 检查项 | 主库基线 | 主库复扫 | 讲义基线（条） | 讲义复扫（条） |','|---|---:|---:|---:|---:|']
    def after(db,k):
        return p['rescan'][db]['totals'].get(k,0) if db in p['rescan'] else '—'
    for k in dict.fromkeys([*NAMES,*m['totals'],*h['totals']]):
        out.append(f"| {NAMES.get(k,k)} | {m['totals'].get(k,0)} | {after('main',k)} | {h['totals'].get(k,0)} | {after('handouts',k)} |")
    if p['rescan'].get('confirmedAt'):
        now=p['rescan'];v=now['svg'];actual=now['main']
        out+=['',f"全量复扫与下方题量统计截至 {now['confirmedAt']}，按已与线上逐批核对的本地内容快照计算。主库复扫 {actual['rows']:,} 题，检查 {sum(actual['stats'].values()):,} 处公式。独立图示中题库 {v['question_bank']['valid']:,} 幅、知识卡 {v['knowledge_base']['valid']:,} 幅通过 XML 检查，失败 {sum(len(v[t]['invalid']) for t in ['question_bank','knowledge_base'])} 幅。"]
    if p.get('r2Audit'):
        r=p['r2Audit']
        out+=['',f"R2 只读实测于 {r['verified']}。核查 {len(r['packs'])} 个原始图片包，合计 {r['bytes']:,} 字节。{r['decoded']:,}/{r['count']:,} 幅通过解码，逐图校对 SHA-256 与索引范围，检查 PNG 数据块 {r['pngChunks']:,} 个，异常 {len(r['errors'])} 条。另有 {len(r['zeroPadding'])} 个 PNG 在结束块后带全零填充，原字节和路径不变。"]
    out+=['','## 教材和考点','',f"全站教材共 {len(c['books'])} 册、{len(c['chapters'])} 章、{len(c['sections']):,} 节。{c['totals']['sections']['unmapped']:,} 节未找到明确的题目或节点关联，另有 {c['totals']['sections'].get('referenceOnly',0):,} 节只有间接关联。未关联不代表教材没有相关习题，保留单独的映射状态。",'',
          '按前台目录和节点关联计数，排除已隔离及题干、答案、解析缺失的记录。艺考使用共享高中六科，并套用项目的抽题检查。弱节点含 1 至 2 题。共用节点补量取两者最大缺口。章节、节、知识卡、课程模块与全部节点明细见同名 JSON。','',
          '| 学段 | 科目 | 节点 | 空节点 | 弱节点 | 补至 3 题所需 |','|---|---|---:|---:|---:|---:|']
    for r in c['summary']:out.append(f"| {aliases[r['stage']]} | {aliases[r['subject']]} | {r['total']} | {r['empty']} | {r['weak']} | {r['gap']} |")
    out+=['',f"合并重复节点后，当前题量口径下需补 {c['uniqueDeficit']:,} 题。恢复残缺题及校正关联后重新计算。",'','## 精品讲义','',
          '| 册别 | 讲次 | 源题 | 样板 | 本轮已验收 | 待修 |','|---|---:|---:|---:|---:|---:|']
    accepted=set(q for b in p['batches'] if b['wave']==3 and b['status']=='done' for q in b['ids'])
    for book in dict.fromkeys(l['book'] for l in p['lectures']):
        ls=[l for l in p['lectures'] if l['book']==book]
        qs=[q for l in ls for q in l['questions']]
        g=sum(q['golden'] for q in qs);d=sum(q['id'] in accepted for q in qs)
        out.append(f"| {book} | {len(ls)} | {len(qs)} | {g} | {d} | {len(qs)-g-d} |")
    out+=['','## 风险与复核','', '选择题字母后带标点、多空答案为单一字符串、题干提到图示，均需结合原题和实际控件判定。补充表的检测仅作线索，部分答案可能由独立原图或其他受保护来源提供。']
    if p.get('surface'):
        x=p['surface'];v=x['totals']
        out+=['','### 页面显示与批改复核','',
              f"核至 {x['checked']}，共 {x['count']:,} 题、显示公式 {x['formulas']:,} 处。初测 214 题的填空线触发文本清理，其中 22 题出现 KaTeX 错误。最新显示错误 {v.get('displayKaTeX',0)}，文字清理警告 {v.get('displayWarning',0)}，顶层选项误含答案 {v.get('answerInControl',0)}。",
              '',f"题库入口按实际字段回放，单选 {x['controls'].get('choice',0):,} 题、多选 {x['controls'].get('multiple',0):,} 题、按序作答 {x['controls'].get('ordered',0):,} 题通过。疑似分空失败 {v.get('fieldsReplay',0)} 条，需结合题型核对。识别到分号或分行的单值文本本身不代表判分失败。公开样本的读取和本地批改回放分开计数。"]
    if p.get('reviewedNodeExclusions'):
        out+=['','### 题目与考点不符','', '原关联仍保留在 D1 中，仅在本次计算补题数量时排除下列不相关的题。']
        for k,v in p['reviewedNodeExclusions'].items():out.append(f"- {k}　{v['node']}　{v['reason']}")
    out+=['','### 编辑记录与未决项']
    for x in p['reviews']+p['openItems']:out+=['',f"- {x['id']}　{x['note']}"]
    out+=['','## 加密备份','']
    for x in sorted(p['backups'],key=lambda r:r['through']):out += [f"- {x['id']}　{x['note']} 公共代码提交 `{x.get('commit','')}`。"]
    if s.get('backupCheckpointsDue'):out+=['','等待独立双库加密回执的批次节点为 '+'、'.join(map(str,s['backupCheckpointsDue']))+'。']
    if not p['backups']:out+=['尚无本轮写入后的双库回执。']
    out+=['','## 断点与证据','', 'JSON 中的 batches 记录领取状态和题号，sourceQueue 按原讲次排列，lectures 保存双版配对。main、handouts、supplemental 保留首轮明细，rescan 记录复扫结果，receipts 记录每批门禁和验收。','']
    for wave in range(2,6):
        left=[b for b in p['batches'] if b['wave']==wave and b['status']=='pending']
        if left:out+=[f"- Wave {wave} 待领取 {len(left)} 批，下一批为 {left[0]['id']}，{left[0]['description']}。"]
    return '\n'.join(out)+'\n'
