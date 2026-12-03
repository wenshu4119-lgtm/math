// 从 Cloudflare D1 实时导出的六科九维精选母题样本（Pages 3-16）
window.BROCHURE_SAMPLES = [
  {
    "page": 3,
    "subjectKey": "math",
    "pageTitle": "数学九维母题 · 函数导数与零点极值",
    "badge": "第03面 · 函数导数高频模型",
    "item": {
      "qId": "qb_math9d_fp_3b449d3ecccb3cb6_c20_i6",
      "stage": "senior",
      "subjectKey": "math",
      "subjectLabel": "数学",
      "chapterTitle": "第20讲 三次函数的图象和性质",
      "manualNodeId": "senior_math_c20_i6",
      "manualNodeTitle": "6 题型六：三次函数的综合问题",
      "difficulty": "中等",
      "questionType": "填空",
      "stem": "某实验室用三次函数模型描述自动巡检小车的安全余量。设 $x$ 为归一化位置，$0\\le x\\le 2$，安全余量为 $M_a(x)=x^3-3ax+2$，其中 $a$ 为待标定的实参数。验收要求：小车在整个巡检区间内的安全余量均不为负，且在某个非端点位置恰好为零。求 $a$ 的值。",
      "options": [],
      "answer": "$a=1$",
      "analysis": "把“全程非负且在内点恰好为零”翻译为“零值在内点取得最小值”，联立函数值与导数条件求参，再回代验证全区间。",
      "enStudy": null,
      "histStudy": null,
      "politicsStudy": null,
      "mathStudy": {
        "version": "2.0-9dim",
        "subject": "senior_math",
        "primaryNode": {
          "nodeId": "senior_math_c20_i6",
          "chapterTitle": "第20讲 三次函数的图象和性质",
          "nodeTitle": "6 题型六：三次函数的综合问题"
        },
        "dim1_prerequisites": {
          "textbookRef": "人教A版高中数学选择性必修第二册第五章《一元函数的导数及其应用》5.1.2《导数的概念及其几何意义》、5.2.1《基本初等函数的导数》、5.2.2《导数的运算》、5.3.2《函数的极值与最大（小）值》。",
          "formulas": [
            {
              "name": "三次多项式逐项求导",
              "formula": "$f(x)=Ax^3+Bx^2+Cx+D\\Rightarrow f'(x)=3Ax^2+2Bx+C$",
              "meaning": "$x$ 是横坐标，$f(x)$ 是图线上对应点的高度；$A,B,C,D$ 是从三次项到常数项前的固定数，不需要比较它们谁大。$f'(x)$ 是该点切线的斜率，不是高度；求导时指数乘到前面，指数再减一，常数项变成零。",
              "whenToUse": "只要题目里出现【三次多项式的导数】或要找【图线上切线水平的位置】，就直接套用上面这个求导公式。"
            },
            {
              "name": "可导函数在内点取最小值的必要条件",
              "formula": "$x_0\\in(l,r),\\quad f(x_0)=\\min_{x\\in[l,r]}f(x)\\quad\\Longrightarrow\\quad f'(x_0)=0$",
              "meaning": "$l,r$ 是区间左右两头的横坐标，$l<x_0<r$ 表示 $x_0$ 严格夹在中间。$f(x_0)$ 是图线在这个区间里的最低高度，可以与别处并列最低；$f'(x_0)=0$ 表示该处切线是水平的。这里要求函数在 $x_0$ 可导。",
              "whenToUse": "只要题目里出现【可导函数在非端点取得最小值】，就直接写出该点的导数为零；反过来只知道导数为零，不能认定它是最低点。"
            }
          ],
          "derivations": [
            {
              "title": "为什么内点最低处的切线必须水平？",
              "explanation": "设 $x_0$ 是最低点的横坐标，取一个足够小的非零位移 $h$，使 $x_0+h$ 仍在区间内。因为 $f(x_0+h)\\ge f(x_0)$，两边减去 $f(x_0)$，得到 $f(x_0+h)-f(x_0)\\ge 0$。从右边走时 $h>0$，除以 $h$ 不改不等号，差商 $\\frac{f(x_0+h)-f(x_0)}{h}\\ge 0$；从左边走时 $h<0$，除以 $h$ 要反向，差商 $\\frac{f(x_0+h)-f(x_0)}{h}\\le 0$。让 $h$ 从左右两侧趋近零，因为函数可导，两侧差商趋向同一个数 $f'(x_0)$。这个数既不小于零，又不大于零，所以只能等于零。"
            }
          ],
          "warmupQuestion": {
            "title": "算出指定位置的切线斜率",
            "stem": "已知 $g(x)=x^3-6x+2$，求 $g'(2)$。",
            "answer": "第一步，把 $A=1,B=0,C=-6,D=2$ 代进求导公式，得到 $g'(x)=3\\cdot1\\cdot x^2+2\\cdot0\\cdot x+(-6)$。第二步，去掉为零的一项，得 $g'(x)=3x^2-6$，再把 $x=2$ 代进去，得 $g'(2)=3\\cdot2^2-6$。第三步，先算平方，再算乘减：$3\\cdot4-6=12-6=6$，所以答案是 $6$。"
          }
        },
        "dim2_decoding": {
          "items": [
            {
              "cue": "整个巡检区间内均不为负",
              "type": "显性条件",
              "translation": "对每个 $x\\in[0,2]$ 都有 $M_a(x)\\ge 0$，两个端点也必须达标。",
              "reflex": "把“整个”圈出来：只验零点附近不够，求出参数后要验全区间。"
            },
            {
              "cue": "在某个非端点位置恰好为零",
              "type": "显性条件",
              "translation": "存在 $x_0\\in(0,2)$，使 $M_a(x_0)=0$。“恰好”修饰余量等于零，不是说题目已经规定零点唯一。",
              "reflex": "把横坐标设为 $x_0$，先写开区间，再写函数值等于零。"
            },
            {
              "cue": "全程非负与内点为零同时成立",
              "type": "隐性条件",
              "translation": "零是全区间最小值，且在可导的内点 $x_0$ 取到，因此 $M_a'(x_0)=0$。",
              "reflex": "在零点方程旁补写导数方程，不把普通零点误当成水平切点。"
            }
          ],
          "goalTranslation": "把标定要求转化为先用 $M_a(x_0)=M_a'(x_0)=0$ 筛出参数，再验证零点确在内点且全区间非负。"
        },
        "dim3_motherModel": {
          "modelName": "区间下界在内点取到：由水平相切逆求参数",
          "recognitionFeatures": [
            "情境给出区间内必须一直满足的下界。",
            "题目还要求在非端点达到该下界。",
            "参数未知，达到下界的位置也未知。",
            "联立条件只筛出候选值，还需要检验区间和全局符号。"
          ],
          "mnemonic": "找下界，定内点；值斜联立，全段验。"
        },
        "dim4_multiSolution": {
          "standardMethod": {
            "title": "最小值与导数联立",
            "coreIdea": "设内点为 $x_0$，由 $M_a'(x_0)=0$ 得 $a=x_0^2$，代入 $M_a(x_0)=0$ 得 $x_0^3=1$。回代后将余量分解为平方因子乘一次因子，直接验证全区间非负。",
            "applicableScene": "给定可导函数、全区间下界和内点取等条件，且导数方程便于消去参数时。"
          },
          "shortcutMethod": {
            "title": "平方因子与系数对照",
            "geometricInsight": "图线在内点接触横轴且两侧不掉到横轴下方。对多项式而言，该零点的重数必须为偶数：若重数为奇数，零点两侧会变号。",
            "fastPath": "三次式的偶数重根只能是二重根，故可写成 $M_a(x)=(x-x_0)^2(x+b)$，其中 $b$ 为实数。展开得 $x^3+(b-2x_0)x^2+(x_0^2-2bx_0)x+bx_0^2$。二次项系数为零，故 $b=2x_0$；常数项给出 $2x_0^3=2$，故 $x_0=1$、$b=2$。一次项系数为 $1-4=-3$，故 $a=1$。平方因子非负且 $x+2>0$，内点 $1$ 处取零。",
            "boundaryWarning": "偶数重根判断只用于零点两侧都在考察区间内的多项式问题；若零点在端点，简单根也可能满足区间非负。即使找到二重根，仍要检查剩余因子在整个区间的符号。"
          }
        },
        "dim5_standardSolution": {
          "diagramSvg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 560 320\" width=\"560\" height=\"320\"><path d=\"M75 260H510l-8 -4m8 4l-8 4M100 281V52l-4 8m4 -8l4 8\" fill=\"none\" stroke=\"#475569\" stroke-width=\"1.5\"/><path d=\"M100 180C220 300 340 420 460 100\" fill=\"none\" stroke=\"none\"/><path d=\"M100 180C220 300 340 420 460 100\" display=\"none\"/><path d=\"M100 180C220 260 340 420 460 100\" fill=\"none\" stroke=\"#2563eb\" stroke-width=\"3\"/><circle cx=\"100\" cy=\"180\" r=\"4\" fill=\"#2563eb\"/><circle cx=\"460\" cy=\"100\" r=\"4\" fill=\"#2563eb\"/><circle cx=\"280\" cy=\"260\" r=\"5\" fill=\"#dc2626\"/><path d=\"M460 258v5\" stroke=\"#475569\"/><g font-family=\"sans-serif\" font-size=\"15\" fill=\"#334155\"><text x=\"77\" y=\"49\">M₁(x)</text><text x=\"517\" y=\"265\">x</text><text x=\"95\" y=\"298\">0</text><text x=\"275\" y=\"298\">1</text><text x=\"455\" y=\"298\">2</text><text x=\"110\" y=\"171\">(0, 2)</text><text x=\"471\" y=\"99\">(2, 4)</text><text x=\"291\" y=\"246\" fill=\"#dc2626\">(1, 0)</text></g></svg>",
          "diagramCaption": "蓝线仅绘制 $a=1$ 时在巡检区间内的函数图像；红点标出图像与零余量线相切的位置。图像帮助理解，非负性由因式分解证明。",
          "legend": [
            {
              "color": "#2563eb",
              "label": "安全余量图像"
            },
            {
              "color": "#dc2626",
              "label": "内点零余量位置"
            },
            {
              "color": "#475569",
              "label": "坐标轴，横轴为零余量线"
            }
          ],
          "totalScore": "5分",
          "steps": [
            {
              "partLabel": "填空",
              "stepTitle": "把验收要求改写为内点最小值条件",
              "content": "设满足条件的位置为 $x_0\\in(0,2)$。由 $M_a(x)\\ge 0$ 对一切 $x\\in[0,2]$ 成立，且 $M_a(x_0)=0$，知 $x_0$ 是最小值点。多项式可导，且 $x_0$ 是内点，故 $M_a'(x_0)=0$。",
              "scoreTag": "2分",
              "scoringPoint": "写出函数值和导数同时为零。"
            },
            {
              "partLabel": "填空",
              "stepTitle": "消去参数，求候选值",
              "content": "由 $M_a'(x)=3x^2-3a$，得 $3x_0^2-3a=0$，即 $a=x_0^2$。代入 $M_a(x_0)=0$，得 $x_0^3-3x_0^2\\cdot x_0+2=0$，即 $-2x_0^3+2=0$，所以 $x_0^3=1$。立方函数严格递增，故 $x_0=1$，从而 $a=1$。",
              "scoreTag": "2分",
              "scoringPoint": "由导数方程消去 $a$，求得唯一候选参数。"
            },
            {
              "partLabel": "填空",
              "stepTitle": "回代验证全区间与内点",
              "content": "当 $a=1$ 时，$M_1(x)=x^3-3x+2=(x-1)^2(x+2)$，因为 $(x^2-2x+1)(x+2)=x^3-3x+2$。对 $x\\in[0,2]$，有 $(x-1)^2\\ge 0$ 且 $x+2\\ge 2>0$，故 $M_1(x)\\ge 0$。又 $1\\in(0,2)$ 且 $M_1(1)=0$，所以 $a=1$ 满足要求。",
              "scoreTag": "1分",
              "scoringPoint": "同时验证全区间非负和内点取零。"
            }
          ]
        },
        "dim6_trapsAndChecks": {
          "traps": [
            {
              "trapTitle": "把全程非负漏成只求一个零点",
              "wrongReason": "只写 $M_a(x_0)=0$ 会把穿过横轴的零点也纳入候选。",
              "selfCheckAction": "在零点方程旁写出依据：“全程非负，所以零点为最低点；又是可导内点，所以导数为零。”"
            },
            {
              "trapTitle": "把闭区间端点当成可套导数条件的内点",
              "wrongReason": "闭区间最小值可能在端点取得，端点取最小值时导数未必为零。",
              "selfCheckAction": "联立前先写 $0<x_0<2$；求得位置后再验一次这两个严格不等号。"
            },
            {
              "trapTitle": "把联立求解当成已经证明参数可行",
              "wrongReason": "零值加水平切线只给出必要条件，其他位置仍有可能低于零。",
              "selfCheckAction": "回代候选参数，用 $(x-1)^2\\ge 0$ 和 $x+2\\ge 2$ 一次覆盖全区间，不靠抽点验算。"
            }
          ],
          "examChecklistMnemonic": "全程看闭段，取等验内点；联立只筛选，回代验全段。"
        },
        "dim7_literacyAndTrend": {
          "coreLiteracies": [
            {
              "name": "数学建模",
              "manifest": "把验收规范分别翻译为全称不等式与存在一个内点取等，而不是把描述性文字当作背景略读。"
            },
            {
              "name": "逻辑推理",
              "manifest": "区分必要条件和充分性验证：先锁定唯一候选，再证明它达标。"
            },
            {
              "name": "直观想象",
              "manifest": "从图像接触横轴但不穿过横轴，联想到水平切线和平方因子。"
            }
          ],
          "gaokaoTrend": "面向 2024–2026 新高考复习，本题用简短情境考查一个典型转化：不给极值点，而由安全下界和内点取等反推参数。训练重点不在繁琐求导，而在分清闭区间上的全称要求、内点上的存在要求，以及求参后的全局验证。"
        },
        "dim8_graphAndVariants": {
          "relatedNodes": [
            {
              "nodeId": "senior_math_c20_i5",
              "relationType": "前序基础",
              "chapterTitle": "第20讲 三次函数的图象和性质",
              "nodeTitle": "5 题型五：三次函数的对称问题",
              "reason": "回到同章前序练习，巩固用导数和图像认识三次函数的极值，再从极值条件反求参数。"
            },
            {
              "nodeId": "senior_math_c21_i1",
              "relationType": "后续迁移",
              "chapterTitle": "第21讲 极值点偏移",
              "nodeTitle": "1 题型一：极值点偏移:加法型",
              "reason": "把极值点横坐标设为未知量，并用驻点方程消元的思路，可迁移到研究极值点与其他特征点的位置关系。"
            },
            {
              "nodeId": "senior_math_c20_i7",
              "relationType": "同级拓展",
              "chapterTitle": "第20讲 三次函数的图象和性质",
              "nodeTitle": "7 题型七：三次函数恒成立问题",
              "reason": "同一专题下的设问变形与方法迁移"
            }
          ],
          "variantQuestion": {
            "sourceNote": "同源变式：既改变模型常数，也改变验收下界，检验能否先平移下界再求参。",
            "stem": "某调试模型的读数为 $R_b(x)=x^3-3bx+19$，其中 $b\\in\\mathbb R$，$x\\in[0,3]$。要求读数全程不低于 $3$，且在某个非端点位置达到 $3$。求 $b$。",
            "hint": "令 $H_b(x)=R_b(x)-3$，再把验收条件翻译为 $H_b$ 在内点取得最小值零。",
            "answer": "设取等点为 $u\\in(0,3)$。由于 $H_b(x)=x^3-3bx+16\\ge 0$ 且 $H_b(u)=0$，可导的内点 $u$ 必须满足 $H_b'(u)=0$。于是 $3u^2-3b=0$，即 $b=u^2$。代入得 $u^3-3u^3+16=0$，即 $2u^3=16$，所以 $u^3=8$，进而 $u=2$、$b=4$。验证：$H_4(x)=x^3-12x+16=(x-2)^2(x+4)$，在 $[0,3]$ 上平方因子非负且 $x+4\\ge 4>0$，又 $2\\in(0,3)$ 且 $H_4(2)=0$。因此 $b=4$。"
          }
        },
        "dim9_masterNote": {
          "noteTitle": "内点触底，逆向求参",
          "coreModel": "区间全程守住下界，且在内点接触下界；先把下界移为零，再用导数逆求参数。",
          "goldenFormulas": "$F(x)=f(x)-L$；若 $F$ 全区间非负且在可导内点 $x_0$ 取零，则 $F(x_0)=F'(x_0)=0$。",
          "pitfallMnemonic": "闭段验全程，开段找触点；联立非结论，回代才收尾。",
          "noteMarkdown": "**核心模型**：读到全程不低于下界，又在非端点达到下界，就先减去下界，把验收条件改写成全区间非负、内点取零。\n**黄金公式/通法**：设触底位置为 $x_0$，对平移后的函数联立 $F(x_0)=F'(x_0)=0$，用导数方程消去参数，再由函数值方程确定位置。\n**考场避坑口诀**：闭段验全程，开段找触点；联立只筛选，回代查符号。端点取最小值时导数未必为零，不能照搬。"
        }
      },
      "diagramSvg": "",
      "imageUrl": "",
      "sourceFileName": "2025–2026新高考母题精编·考点消灯教研组",
      "reviewStatus": "approved"
    }
  },
  {
    "page": 4,
    "subjectKey": "math",
    "pageTitle": "数学九维母题 · 三角函数图像与周期定位",
    "badge": "第04面 · 三角函数必拿模型",
    "item": {
      "qId": "qb_math9d_fp_1e06aedf74ada80d_c30_i3",
      "stage": "senior",
      "subjectKey": "math",
      "subjectLabel": "数学",
      "chapterTitle": "第30讲 三角函数的图像与性质",
      "manualNodeId": "senior_math_c30_i3",
      "manualNodeTitle": "3 题型三：函数的周期性",
      "difficulty": "中等",
      "questionType": "选择",
      "stem": "某展馆的灯带控制器从启动时刻开始计时，经过 $t$ 秒时的亮度指数为 $L(t)=3+2\\cos(\\omega t+\\frac{\\pi}{3})$，其中 $t\\ge 0$，$\\omega>0$。调试记录显示：灯带在第 $2$ 秒和第 $7$ 秒都达到最高亮度，且在这两个时刻之间恰好还有一次达到最高亮度。则 $\\omega$ 的值为（　　）",
      "options": [
        "A. $\\frac{2\\pi}{5}$",
        "B. $\\frac{4\\pi}{5}$",
        "C. $\\frac{6\\pi}{5}$",
        "D. $\\frac{11\\pi}{6}$"
      ],
      "answer": "B，$\\omega=\\frac{4\\pi}{5}$。",
      "analysis": "两个峰值时刻之间恰有一个峰值，说明五秒跨过两个最小正周期，但由此算出的参数无法满足启动相位，因此原题无解。",
      "enStudy": null,
      "histStudy": null,
      "politicsStudy": null,
      "mathStudy": {
        "version": "2.0-9dim",
        "subject": "senior_math",
        "primaryNode": {
          "nodeId": "senior_math_c30_i3",
          "chapterTitle": "第30讲 三角函数的图像与性质",
          "nodeTitle": "3 题型三：函数的周期性"
        },
        "dim1_prerequisites": {
          "textbookRef": "人教A版《普通高中教科书·数学》必修第一册第五章《三角函数》，5.4.1《正弦函数、余弦函数的图象》，5.4.2《正弦函数、余弦函数的性质》，5.6《函数 $y=A\\sin(\\omega x+\\varphi)$》。",
          "formulas": [
            {
              "name": "余弦型模型的峰值条件",
              "formula": "$L(t)=B+A\\cos(\\omega t+\\varphi),\\quad L(t)=B+A\\iff \\omega t+\\varphi=2k\\pi\\ (k\\in\\mathbb Z;\\ A>0,\\ \\omega>0)$",
              "meaning": "$t$ 是横轴上的时间，$L(t)$ 是纵轴上的亮度，$B$ 是中线高度，$A$ 是峰顶比中线高出的量，$\\omega$ 决定角度每秒增加多少，$\\varphi$ 是启动时的角度。余弦最大是 $1$，所以最高亮度是 $B+A$。$\\pi$ 是半圈对应的弧度数，整数 $k$ 用来标记角度到达了哪一个整圈位置。",
              "whenToUse": "只要题目里出现【某时刻达到最高亮度】，且余弦前的系数为正，就把那个时刻对应的角度写成整圈数。"
            },
            {
              "name": "最小正周期与峰距",
              "formula": "$T=\\frac{2\\pi}{\\omega},\\qquad t_b-t_a=(m+1)T$",
              "meaning": "$T$ 是图上相邻两座峰顶之间的横向距离，也就是完整重复一次所需的时间；$\\omega$ 是角度每秒增加的量，$2\\pi$ 是一整圈。$t_a,t_b$ 分别是左、右两个已知峰顶的时刻，$m$ 是它们之间的峰顶个数，不算两端。",
              "whenToUse": "只要题目里出现【两个时刻均为峰值，之间恰有若干个峰值】，就先把中间峰顶数加一，得到完整周期数。"
            }
          ],
          "derivations": [
            {
              "title": "为什么相邻峰顶的距离就是最小正周期",
              "explanation": "设某个峰顶时刻为 $t_1$，下一个峰顶时刻为 $t_2$。两个角度分别为 $\\omega t_1+\\varphi=2k\\pi$ 和 $\\omega t_2+\\varphi=2(k+1)\\pi$。后式减前式，得到 $\\omega t_2+\\varphi-\\omega t_1-\\varphi=2k\\pi+2\\pi-2k\\pi$，整理为 $\\omega(t_2-t_1)=2\\pi$，两边除以 $\\omega$ 得 $t_2-t_1=\\frac{2\\pi}{\\omega}$。经过这么长时间，任意时刻的角度都增加 $2\\pi$，余弦值不变，所以它是周期。更短的正平移连一个峰顶都无法送到下一个峰顶，因此不可能是周期。"
            }
          ],
          "warmupQuestion": {
            "title": "两秒一轮，角速度是多少？",
            "stem": "若 $y=3+2\\cos(\\omega t)$ 的最小正周期是 $2$ 秒，且 $\\omega>0$，求 $\\omega$。",
            "answer": "第一步，把 $T=2$ 代进 $T=\\frac{2\\pi}{\\omega}$，得到 $2=\\frac{2\\pi}{\\omega}$。第二步，等式两边同乘 $\\omega$，得到 $2\\omega=2\\pi$。第三步，两边同除以 $2$，得到 $\\omega=\\pi$。"
          }
        },
        "dim2_decoding": {
          "items": [
            {
              "cue": "第 $2$ 秒和第 $7$ 秒都达到最高亮度",
              "type": "显性条件",
              "translation": "两个时刻对应的角度都必须是 $2\\pi$ 的整数倍，不只是两次亮度相等。",
              "reflex": "先把“最高”翻译成余弦值为 $1$。"
            },
            {
              "cue": "两个时刻之间恰好还有一次",
              "type": "隐性条件",
              "translation": "不计两端，中间恰有一座峰顶，所以两端相隔两个完整周期。",
              "reflex": "画左、中、右三个点，数出两个间隔。"
            },
            {
              "cue": "启动相位固定为 $\\frac{\\pi}{3}$",
              "type": "设问转化",
              "translation": "峰距只确定角速度的候选值；还要检查该相位是否让候选值对应的曲线在第 $2$ 秒到达峰顶。",
              "reflex": "求完候选值，至少回代一个已知峰时。"
            }
          ],
          "goalTranslation": "先由峰顶间隔和峰数确定唯一候选角速度，再用任一已知峰时验证固定相位是否相容。"
        },
        "dim3_motherModel": {
          "modelName": "峰值时刻反推角速度：峰距定频率，单峰验相位",
          "recognitionFeatures": [
            "模型是平移、伸缩后的余弦波",
            "题目给出两个峰值发生时刻及其间峰数",
            "初相位已知，求出的角速度还需要回代核验"
          ],
          "mnemonic": "认峰顶，数间隔；先定频，再验相。"
        },
        "dim4_multiSolution": {
          "standardMethod": {
            "title": "峰值角度列式相减",
            "coreIdea": "设左端峰角为 $2k\\pi$，则右端峰角为 $2(k+2)\\pi$。相减得到 $5\\omega=4\\pi$，再把 $\\omega$ 代回左端方程检验 $k$ 是否为整数。",
            "applicableScene": "已知两个准确峰时和中间峰数，且模型相位固定。"
          },
          "shortcutMethod": {
            "title": "画三峰，先读峰距",
            "geometricInsight": "三座依次出现的峰顶等距；左右峰横向相差五秒，中峰就在正中间。",
            "fastPath": "直接读出 $T=\\frac52$，由 $\\omega=\\frac{2\\pi}{T}$ 得到唯一候选值 $\\frac{4\\pi}{5}$，再检查首峰角度。",
            "boundaryWarning": "只有同一非恒定余弦波的同类相邻峰值才能直接定周期；本题固定相位与候选值不相容，不能把候选值直接当作答案。"
          }
        },
        "dim5_standardSolution": {
          "diagramSvg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 560 320\" width=\"560\" height=\"320\" role=\"img\" aria-label=\"三个等距峰值时刻的排布\"><rect width=\"560\" height=\"320\" fill=\"#fff\"/><path d=\"M48 248H524m-8-5 8 5-8 5\" fill=\"none\" stroke=\"#334155\" stroke-width=\"2\"/><path d=\"M160 94V248M310 94V248M460 94V248\" stroke=\"#94a3b8\" stroke-dasharray=\"5 5\"/><path d=\"M160 151V167M160 159H310M310 151V167M310 159H460M460 151V167\" fill=\"none\" stroke=\"#d97706\" stroke-width=\"2\"/><g fill=\"#2563eb\"><circle cx=\"160\" cy=\"94\" r=\"5\"/><circle cx=\"310\" cy=\"94\" r=\"5\"/><circle cx=\"460\" cy=\"94\" r=\"5\"/></g><g text-anchor=\"middle\" font-family=\"sans-serif\" font-size=\"16\" fill=\"#334155\"><text x=\"160\" y=\"76\">左峰</text><text x=\"310\" y=\"76\">中峰</text><text x=\"460\" y=\"76\">右峰</text><text x=\"235\" y=\"146\" fill=\"#b45309\">T</text><text x=\"385\" y=\"146\" fill=\"#b45309\">T</text><text x=\"160\" y=\"275\">2</text><text x=\"310\" y=\"275\">4.5</text><text x=\"460\" y=\"275\">7</text><text x=\"523\" y=\"275\">t / 秒</text></g></svg>",
          "diagramCaption": "仅按调试记录绘制峰位排布：两段横距相等，中峰应在第 $4.5$ 秒。此图用于读峰距，并不表示给定相位的曲线实际通过这些峰位。",
          "legend": [
            {
              "color": "#2563eb",
              "label": "记录条件要求的峰位"
            },
            {
              "color": "#d97706",
              "label": "相邻峰位之间的时间间隔"
            }
          ],
          "totalScore": "5分",
          "steps": [
            {
              "partLabel": "第1步",
              "stepTitle": "从峰数确定周期数",
              "content": "余弦系数 $2>0$，故最高亮度为 $3+2=5$，每个最小正周期恰有一次达到。两端峰顶之间另有一次峰值，所以从左端峰顶到中间峰顶、从中间峰顶到右端峰顶各经过一个周期。于是 $7-2=2T$，即 $T=\\frac52$。",
              "scoreTag": "2分",
              "scoringPoint": "识别五秒包含两个最小正周期"
            },
            {
              "partLabel": "第2步",
              "stepTitle": "计算角速度候选值",
              "content": "由 $T=\\frac{2\\pi}{\\omega}$ 得 $\\frac52=\\frac{2\\pi}{\\omega}$。两边乘 $2\\omega$ 得 $5\\omega=4\\pi$，再除以 $5$ 得 $\\omega=\\frac{4\\pi}{5}$。",
              "scoreTag": "1分",
              "scoringPoint": "由周期得到唯一候选值"
            },
            {
              "partLabel": "第3步",
              "stepTitle": "回代检验固定相位",
              "content": "代入第 $2$ 秒对应的角度，得到 $2\\times\\frac{4\\pi}{5}+\\frac{\\pi}{3}=\\frac{8\\pi}{5}+\\frac{\\pi}{3}=\\frac{24\\pi+5\\pi}{15}=\\frac{29\\pi}{15}$。它除以 $2\\pi$ 得 $\\frac{29}{30}$，不是整数，故第 $2$ 秒并未达到最高亮度。唯一候选值不满足原题，严格说四个选项均不成立。",
              "scoreTag": "2分",
              "scoringPoint": "核验第 $2$ 秒的峰值条件"
            }
          ]
        },
        "dim6_trapsAndChecks": {
          "traps": [
            {
              "trapTitle": "把五秒当成一个周期",
              "wrongReason": "只看到两个已知峰时，漏读中间还有一次峰值。",
              "selfCheckAction": "把两端与中间峰都标出来，数间隔，不数点。"
            },
            {
              "trapTitle": "算出候选值就选答案",
              "wrongReason": "相减消去了相位，也丢掉了峰顶必须在指定时刻出现的约束。",
              "selfCheckAction": "把候选值代入任一已知峰时，检查所得角度除以 $2\\pi$ 是否为整数。"
            },
            {
              "trapTitle": "把等高当成同相位",
              "wrongReason": "一般亮度下，一条水平线可在同一周期内与余弦图像相交两次。",
              "selfCheckAction": "先圈出“最高”，确认题目给的是峰顶而不是一般等高点。"
            }
          ],
          "examChecklistMnemonic": "最高先认峰，中间数空档；周期定快慢，回代查整圈。"
        },
        "dim7_literacyAndTrend": {
          "coreLiteracies": [
            {
              "name": "数学建模",
              "manifest": "把灯带调试记录中的时刻和次数翻译为峰值方程与周期数。"
            },
            {
              "name": "直观想象",
              "manifest": "通过三个等距峰位识别两个周期。"
            },
            {
              "name": "逻辑推理",
              "manifest": "区分峰距给出的必要条件与回代后才能确认的相容性。"
            }
          ],
          "gaokaoTrend": "面向 2024–2026 新高考复习，可把周期性从直接套公式推进到读运行记录、反求参数和核验模型。关键不在情境术语，而在辨别峰值、重复次数与初相位分别提供了什么约束。"
        },
        "dim8_graphAndVariants": {
          "relatedNodes": [
            {
              "nodeId": "senior_math_c30_i2",
              "relationType": "前序基础",
              "chapterTitle": "第30讲 三角函数的图像与性质",
              "nodeTitle": "2 题型二：函数的奇偶性",
              "reason": "从余弦图像识别峰顶及峰顶的等间距，是把亮度记录转为周期信息的基础。"
            },
            {
              "nodeId": "senior_math_c30_i4",
              "relationType": "同级升维",
              "chapterTitle": "第30讲 三角函数的图像与性质",
              "nodeTitle": "4 题型四：函数的单调性",
              "reason": "把周期约束与最值、相位联立，区分候选参数和真正可行的参数。"
            },
            {
              "nodeId": "senior_math_c30_i5",
              "relationType": "后续迁移",
              "chapterTitle": "第30讲 三角函数的图像与性质",
              "nodeTitle": "5 题型五：函数的对称性(对称轴、对称中心)",
              "reason": "进一步向综合压轴题型迁移拔高"
            }
          ],
          "variantQuestion": {
            "sourceNote": "原创同源变式：由峰距定角速度，再由峰位确定标准范围内的初相位。",
            "stem": "某灯带的亮度指数为 $L(t)=3+2\\cos(\\omega t+\\varphi)$，其中 $t\\ge0$、$\\omega>0$、$0\\le\\varphi<2\\pi$。第 $2$ 秒与第 $7$ 秒均为最高亮度，且两时刻之间恰好还有一次达到最高亮度。求 $\\omega$ 和 $\\varphi$。",
            "hint": "先数峰顶间隔求周期，再用第 $2$ 秒的峰值确定初相位。",
            "answer": "三座峰顶之间有两个间隔，所以 $2T=7-2=5$，得 $T=\\frac52$，从而 $\\omega=\\frac{2\\pi}{5/2}=\\frac{4\\pi}{5}$。由第 $2$ 秒达到峰值，得 $\\frac{8\\pi}{5}+\\varphi=2k\\pi$，即 $\\varphi=2k\\pi-\\frac{8\\pi}{5}$。因为 $0\\le\\varphi<2\\pi$，只有 $k=1$ 合适，故 $\\varphi=\\frac{2\\pi}{5}$。从第 $2$ 秒起每隔 $\\frac52$ 秒达到下一次峰值，因此后续两峰恰在第 $4.5$ 秒和第 $7$ 秒，符合题意。"
          }
        },
        "dim9_masterNote": {
          "noteTitle": "周期逆推：峰距定频，峰位验相",
          "coreModel": "先从峰顶间隔反推周期，再用具体峰顶发生时刻验证相位。",
          "goldenFormulas": "$t_b-t_a=(m+1)T$；$T=\\frac{2\\pi}{\\omega}$；峰顶满足 $\\omega t+\\varphi=2k\\pi$。",
          "pitfallMnemonic": "峰数加一是间隔，求完频率验整圈。",
          "noteMarkdown": "**核心模型**：把最高亮度看成波峰。已知两端都是峰顶，先数严格位于两端之间的峰顶，再把相邻峰顶之间的空档逐段标出来。\n**黄金公式/通法**：中间峰数加一就是周期数。用总时差除以周期数，再用一整圈的弧度数除以周期，得到角速度的唯一候选值。\n**考场避坑口诀**：只数空档不数点；先凭峰距定快慢，再代峰时验整圈。亮度相等不代表同处波峰，固定相位不相容时，候选值不能作答。"
        }
      },
      "diagramSvg": "",
      "imageUrl": "",
      "sourceFileName": "2025–2026新高考母题精编·考点消灯教研组",
      "reviewStatus": "approved"
    }
  },
  {
    "page": 5,
    "subjectKey": "math",
    "pageTitle": "数学九维母题 · 等差数列与逆推参量模型",
    "badge": "第05面 · 数列规律核心抢分",
    "item": {
      "qId": "qb_math9d_fp_ada94c75928afa93_c45_i9",
      "stage": "senior",
      "subjectKey": "math",
      "subjectLabel": "数学",
      "chapterTitle": "第45讲 数列的综合应用",
      "manualNodeId": "senior_math_c45_i9",
      "manualNodeTitle": "9 题型九：整数的存在性问题(不定方程)",
      "difficulty": "中等",
      "questionType": "解答",
      "stem": "某校科技节按批次发放材料包。第一批发放 $a$ 个，从第二批起，每批都比前一批多发 $d$ 个，其中 $a,d$ 均为正整数。前四批共发放 $34$ 个。活动结束时，恰好发完了库存的 $57$ 个材料包，且最后一批也按原计划足量发放。求所有可能的每批增量 $d$ 及相应的发放总批数 $n$，并说明没有遗漏。",
      "options": [],
      "answer": "唯一可能是 $d=1$、$n=6$，此时第一批发放 $a=7$ 个。",
      "analysis": "用前四批总量消去首项，把恰好清库翻译成整数方程，再用批数上界和整除条件锁定唯一解。",
      "enStudy": null,
      "histStudy": null,
      "politicsStudy": null,
      "mathStudy": {
        "version": "2.0-9dim",
        "subject": "senior_math",
        "primaryNode": {
          "nodeId": "senior_math_c45_i9",
          "chapterTitle": "第45讲 数列的综合应用",
          "nodeTitle": "9 题型九：整数的存在性问题(不定方程)"
        },
        "dim1_prerequisites": {
          "textbookRef": "人教A版普通高中教科书《数学》选择性必修第二册，第四章《数列》，4.2《等差数列》：4.2.1《等差数列的概念》、4.2.2《等差数列的前 $n$ 项和》。",
          "formulas": [
            {
              "name": "等差数列的通项",
              "formula": "$a_k=a+(k-1)d$",
              "meaning": "$a$ 是第一个数，也就是第一批的发放量；$k$ 是要找的那一批的编号；$a_k$ 是第 $k$ 批的发放量；$d$ 是每往后一批增加的个数。从第 $1$ 批数到第 $k$ 批，一共前进 $k-1$ 次。本题 $d>0$，所以发放量从前往后变大，前 $k$ 批中第 $k$ 批最多。",
              "whenToUse": "只要题目里出现【每批都比前一批多发同样多的个数】，又要找某一批发了多少，你就直接套用上面这个公式。"
            },
            {
              "name": "等差数列的前若干项和",
              "formula": "$S_k=\\frac{k(a+a_k)}{2}=\\frac{k[2a+(k-1)d]}{2}$",
              "meaning": "$S_k$ 是从第 $1$ 批到第 $k$ 批一共发出的个数；$k$ 是批数；$a$ 是排在最前面的第一批发放量；$a_k$ 是排在最后面的第 $k$ 批发放量；$d$ 是相邻两批的增量。本题第一批最少、第 $k$ 批最多，两端数量的平均值乘批数就是总量。",
              "whenToUse": "只要已确定每批发放量按固定差值变化，题目又出现【前几批共发】或【恰好发完】且最后一批足量，你就直接套用上面这个公式列总量等式。"
            }
          ],
          "derivations": [
            {
              "title": "为什么等差数列可以用首尾平均数求和？",
              "explanation": "把同一个总量按两个方向各写一遍：$S_k=a+(a+d)+\\cdots+[a+(k-1)d]$，$S_k=[a+(k-1)d]+[a+(k-2)d]+\\cdots+a$。把两行同一位置的数相加：第一对是 $a+[a+(k-1)d]=2a+(k-1)d$；第 $i$ 对是 $[a+(i-1)d]+[a+(k-i)d]=2a+[(i-1)+(k-i)]d=2a+(k-1)d$，其中 $i$ 从 $1$ 到 $k$。所以 $2S_k=k[2a+(k-1)d]$。两边同除以 $2$，得 $S_k=\\frac{k[2a+(k-1)d]}{2}$。又因 $a_k=a+(k-1)d$，所以 $2a+(k-1)d=a+a_k$，于是 $S_k=\\frac{k(a+a_k)}{2}$。"
            }
          ],
          "warmupQuestion": {
            "title": "先练一次直接代入",
            "stem": "第一批发放 $7$ 个材料包，以后每批比前一批多发 $1$ 个。前四批共发多少个？",
            "answer": "第一步，把第一批发放量 $7$ 代入 $a$，把增量 $1$ 代入 $d$，把批数 $4$ 代入 $k$，得到 $S_4=\\frac{4[2\\times7+(4-1)\\times1]}{2}$。第二步，先算括号：$2\\times7=14$，$(4-1)\\times1=3$，所以括号内是 $14+3=17$。第三步，算得 $S_4=\\frac{4\\times17}{2}=34$，即前四批共发 $34$ 个。"
          }
        },
        "dim2_decoding": {
          "items": [
            {
              "cue": "每批都比前一批多发 $d$ 个",
              "type": "显性条件",
              "translation": "批次发放量构成首项为 $a$、公差为 $d$ 的等差数列，且 $a,d\\in\\mathbb{Z}_{>0}$。",
              "reflex": "先记下正整数限制；后面放缩时能够用 $d\\ge1$，不能只用 $d>0$。"
            },
            {
              "cue": "前四批共发放 $34$ 个",
              "type": "显性条件",
              "translation": "$S_4=34$，即 $2(2a+3d)=34$，因此 $2a+3d=17$。",
              "reflex": "这是用来消首项的条件；优先整体替换 $2a+3d$，不用急着把 $a$ 写成分式。"
            },
            {
              "cue": "恰好发完 $57$ 个，且最后一批足量",
              "type": "隐性条件",
              "translation": "完整的 $n$ 批总量恰好为 $57$，即 $S_n=57$。由于每批发放量都为正，累计量严格增加；由 $S_n>S_4$ 得 $n>4$。",
              "reflex": "写等号，不写成最后一批发不满时才用的夹逼不等式；同时圈出 $n\\ge5$。"
            },
            {
              "cue": "求所有可能，并说明没有遗漏",
              "type": "设问转化",
              "translation": "先从整数方程筛出全部候选，再验证候选能否还原成正整数首项和符合情境的批次。",
              "reflex": "解出一组只是证明可行；给出覆盖全部候选的范围和筛法，才证明无遗漏。"
            }
          ],
          "goalTranslation": "把逆推增量与批数改写为求 $n[17+(n-4)d]=114$ 的受限整数解，并回代检验首项。"
        },
        "dim3_motherModel": {
          "modelName": "固定前段总量、逆推等差批次参数的整数存在性模型",
          "recognitionFeatures": [
            "相邻批次的数量按正整数差值变化，而首项和差值未知。",
            "已知某个固定批次的累计量，以及未知批次的终点累计量。",
            "要求找全整数参数，必须兼顾候选范围、整除和回代验证。"
          ],
          "mnemonic": "前段列和消首项，终点列和看因子；正差压紧批数界，逐个回代验整数。"
        },
        "dim4_multiSolution": {
          "standardMethod": {
            "title": "消首项后，先定范围再用整除",
            "coreIdea": "由 $2a+3d=17$ 得 $n[17+(n-4)d]=114$。利用 $d\\ge1$ 把左边压出下界 $n(n+13)$，排除 $n\\ge7$；再用 $n$ 必须整除 $114$ 排除 $5$，留下 $6$。",
            "applicableScene": "已知前段总量和最终总量，消元后总批数成为整数乘积的一个因子，且参数的最小值能压缩批数范围。"
          },
          "shortcutMethod": {
            "title": "比较第六批的累计量",
            "geometricInsight": "把各批数量想象成依次升高的柱子。固定前四根柱子的总量后，增量越大，第五、第六根柱子的总量越大，因此可以用最小增量下的累计量作比较。",
            "fastPath": "由 $2a+3d=17$ 和 $a\\ge1$ 得 $d\\le5$。第 $5$ 批发 $a+4d=\\frac{17-3d}{2}+4d=\\frac{17+5d}{2}\\le21$ 个，因此 $S_5\\le55<57$，必须有 $n\\ge6$。又 $S_6=3(2a+5d)=3(17+2d)=51+6d\\ge57$。若 $n>6$，则 $S_n>S_6\\ge57$，矛盾；故 $n=6$，且 $51+6d=57$，得 $d=1$、$a=7$。",
            "boundaryWarning": "这种快法之所以能直接定批数，是因为在所有可行增量下都能夹出 $S_5<57\\le S_6$，并且最后一批必须足量。若第六批允许少发，$S_6>57$ 也可能清库，不能由清库反推 $S_6=57$；若换了总量，也要重新验证这组不等式。"
          }
        },
        "dim5_standardSolution": {
          "diagramSvg": "",
          "diagramCaption": "",
          "legend": [],
          "totalScore": "12分",
          "steps": [
            {
              "partLabel": "第1步",
              "stepTitle": "用前四批总量锁定首项与增量的关系",
              "content": "每批发放量构成首项为 $a$、公差为 $d$ 的等差数列。由前四批共发 $34$ 个，得 $\\frac{4[2a+(4-1)d]}{2}=34$，即 $2(2a+3d)=34$。两边除以 $2$，得 $2a+3d=17$。",
              "scoreTag": "3分",
              "scoringPoint": "建立等差数列求和等式，得到消元关系。"
            },
            {
              "partLabel": "第2步",
              "stepTitle": "把清库条件化成整数乘积",
              "content": "最后一批足量，故 $S_n=57$。由于各批发放量为正且 $57>34=S_4$，有 $n\\ge5$。由求和公式，$n[2a+(n-1)d]=114$。括号内 $2a+(n-1)d=(2a+3d)+(n-4)d=17+(n-4)d$，所以 $n[17+(n-4)d]=114$。",
              "scoreTag": "3分",
              "scoringPoint": "正确翻译足量清库，得到整数方程和批数下界。"
            },
            {
              "partLabel": "第3步",
              "stepTitle": "用范围和整除筛尽批数",
              "content": "因为 $d\\ge1$ 且 $n-4>0$，所以 $114=n[17+(n-4)d]\\ge n[17+(n-4)]=n(n+13)$。若 $n\\ge7$，则 $n(n+13)\\ge7\\times20=140>114$，矛盾。因此 $n$ 只能为 $5$ 或 $6$。方程中方括号内是整数，故 $n$ 必须整除 $114$。由于 $114=5\\times22+4$，排除 $n=5$，只剩 $n=6$。",
              "scoreTag": "4分",
              "scoringPoint": "利用整数下界排除大批数，再用整除排除剩余候选。"
            },
            {
              "partLabel": "第4步",
              "stepTitle": "回代并验证存在性",
              "content": "代入 $n=6$，得 $6(17+2d)=114$，故 $17+2d=19$，从而 $d=1$。由 $2a+3d=17$ 得 $2a=14$，所以 $a=7$。六批依次发放 $7,8,9,10,11,12$ 个，前四批共 $34$ 个，最后两批共 $23$ 个，恰好足量发完 $57$ 个。故唯一解为 $d=1$、$n=6$。",
              "scoreTag": "2分",
              "scoringPoint": "求出正整数参数并检验原条件，明确解的唯一性。"
            }
          ]
        },
        "dim6_trapsAndChecks": {
          "traps": [
            {
              "trapTitle": "把足量清库当成发到一半清库",
              "wrongReason": "只看到库存用完，就写 $S_{n-1}<57\\le S_n$；这样会把第 $n$ 批少发的情况也纳入候选。",
              "selfCheckAction": "回看题干是否说最后一批足量；本题必须写 $S_n=57$。"
            },
            {
              "trapTitle": "放缩前不查乘数正负",
              "wrongReason": "直接把 $(n-4)d$ 换成下界 $n-4$，却没有先证明 $n-4>0$；如果乘数为负，不等号方向就会反过来。",
              "selfCheckAction": "先由正项和 $57>34$ 写出 $n\\ge5$，再用 $d\\ge1$ 放缩。"
            },
            {
              "trapTitle": "把整除当成可行的充分条件",
              "wrongReason": "批数整除 $114$ 只说明过了第一道筛，解出的 $d$ 或 $a$ 仍可能不是正整数。",
              "selfCheckAction": "筛出批数后逐个求 $d,a$，查正性、整数性，最后验前四批和最终总量。"
            }
          ],
          "examChecklistMnemonic": "足批写等号，放缩先验号；整除筛候选，正整验到头。"
        },
        "dim7_literacyAndTrend": {
          "coreLiteracies": [
            {
              "name": "数学建模",
              "manifest": "把发放规则、阶段总量和足量清库分别翻译为固定公差、前四项和与前若干项和等式。"
            },
            {
              "name": "逻辑推理",
              "manifest": "先证明所有可行批数都落在有限范围，再用整除排除候选，最后用实际批次证明留下的解确实可行。"
            },
            {
              "name": "数学运算",
              "manifest": "按 $2a+3d$ 整体消元，保留批数乘整数的结构，避免把方程展开后丢失整除信息。"
            }
          ],
          "gaokaoTrend": "面向 2024–2026 新高考复习，宜把本题作为课本求和公式在离散情境中的迁移训练：题面不直接给出首项和公差，而给过程记录要求逆推。训练重点是读准足量边界、把整数性用于缩小搜索范围，并区分找到一组解与证明解已找全；不把这种训练方向当作对具体年份考题的预测。"
        },
        "dim8_graphAndVariants": {
          "relatedNodes": [
            {
              "nodeId": "senior_math_c45_i8",
              "relationType": "前序基础",
              "chapterTitle": "第45讲 数列的综合应用",
              "nodeTitle": "8 题型八：蛛网图问题",
              "reason": "可作本讲前序衔接：先练把批次规则和累计量写成数列关系，再加入整数限制。"
            },
            {
              "nodeId": "senior_math_c45_i10",
              "relationType": "同级升维",
              "chapterTitle": "第45讲 数列的综合应用",
              "nodeTitle": "10 题型十：数列与函数的交汇问题",
              "reason": "可作本讲同级拓展：保留批次模型，把固定库存改成待确定的整数参数，比较可行总量。"
            },
            {
              "nodeId": "senior_math_c45_i11",
              "relationType": "后续迁移",
              "chapterTitle": "第45讲 数列的综合应用",
              "nodeTitle": "11 题型十一：数列与导数的交汇问题",
              "reason": "进一步向综合压轴题型迁移拔高"
            }
          ],
          "variantQuestion": {
            "sourceNote": "原创同源变式：把清库总量改为 $50$，检验能否重新确定批数边界，而非照搬母题答案。",
            "stem": "某校按批次发放材料包，第一批发放 $a$ 个，此后每批比前一批多发 $d$ 个，其中 $a,d$ 均为正整数。前四批共发 $34$ 个，最后一批足量发放后恰好发完 $50$ 个。求所有可能的 $(a,d,n)$，其中 $n$ 为总批数。",
            "hint": "前四批给出的消元关系不变；把新的总量代入整数乘积，再试着从 $n\\ge6$ 推出矛盾。",
            "answer": "由 $S_4=34$ 得 $2(2a+3d)=34$，所以 $2a+3d=17$。由于 $50>34$ 且各批发放量为正，故 $n\\ge5$。由 $S_n=50$ 得 $n[17+(n-4)d]=100$。由于 $d\\ge1$，有 $100\\ge n(n+13)$；若 $n\\ge6$，则 $n(n+13)\\ge6\\times19=114>100$，矛盾。故 $n=5$。代入得 $5(17+d)=100$，所以 $d=3$；再由 $2a+9=17$ 得 $a=4$。五批分别发 $4,7,10,13,16$ 个，前四批合计 $34$ 个，五批合计 $50$ 个。因此唯一解为 $(4,3,5)$。"
          }
        },
        "dim9_masterNote": {
          "noteTitle": "累计量逆推：先限批数，再筛整数",
          "coreModel": "用已知前段累计量消去首项，把未知终点批数转化为受约束的整数因子。",
          "goldenFormulas": "$2S_n=n[2a+(n-1)d]$；固定前四批总量后，$2S_n=n[2a+3d+(n-4)d]$，可整体替换 $2a+3d$。",
          "pitfallMnemonic": "足量用等号，放缩先看号，整除不收工，回代才定案。",
          "noteMarkdown": "**核心模型**：每批比上一批多同样多，先用已知的前段总量锁定首项与增量的关系，再从终点总量逆推批数。最后一批足量，才把清库写成完整批次的求和等式。\n**黄金公式/通法**：总量等于批数乘首尾平均数。先整体消去首项，再用正整数增量至少为一压出批数上界，最后用整除筛掉不合格批数。\n**考场避坑口诀**：足量用等号，放缩先看号，整除不收工。逐一回代查首项和增量是否为正整数，两个总量都对上，才算找全。"
        }
      },
      "diagramSvg": "",
      "imageUrl": "",
      "sourceFileName": "2025–2026新高考母题精编·考点消灯教研组",
      "reviewStatus": "approved"
    }
  },
  {
    "page": 6,
    "subjectKey": "math",
    "pageTitle": "数学九维母题 · 立体几何空间与截面逆推",
    "badge": "第06面 · 立体几何公式链",
    "item": {
      "qId": "qb_math9d_fp_13dbf6ad02b8fb35_c56_i1",
      "stage": "senior",
      "subjectKey": "math",
      "subjectLabel": "数学",
      "chapterTitle": "第56讲 立体几何解答题",
      "manualNodeId": "senior_math_c56_i1",
      "manualNodeTitle": "1 题型一：非常规空间几何体为载体",
      "difficulty": "中等",
      "questionType": "解答",
      "stem": "某展馆制作一件封闭的透光展罩，其外形为正四棱台。下底面是边长为 $6$ dm 的正方形，上底面是边长为 $2$ dm 的正方形；两底面平行、中心的连线垂直于底面，且对应边平行、方向一致。忽略板材厚度和接缝，下底面不使用透光板，上底面和四个侧面均使用透光板。设两底面间的距离为 $h$ dm，且 $h>0$。\n（1）取一组对应底边的中点，求这两个中点之间的距离（用 $h$ 表示），并写出透光板总面积 $S$ 关于 $h$ 的表达式。\n（2）若实测透光板总面积为 $(4+32\\sqrt{5})\\,\\mathrm{dm}^2$，求展罩的高度及其围成的空间体积，并说明满足要求的高度为何唯一。",
      "options": [],
      "answer": "（1）两中点间的距离为 $\\sqrt{h^2+4}$ dm，$S=(4+16\\sqrt{h^2+4})\\,\\mathrm{dm}^2$。（2）唯一高度为 $4$ dm，体积为 $\\dfrac{208}{3}\\,\\mathrm{dm}^3$。",
      "analysis": "把透光板面积扣除上底面积后换成侧面斜高，再用轴截面中的直角三角形反求唯一正高度，最后求体积。",
      "enStudy": null,
      "histStudy": null,
      "politicsStudy": null,
      "mathStudy": {
        "version": "2.0-9dim",
        "subject": "senior_math",
        "primaryNode": {
          "nodeId": "senior_math_c56_i1",
          "chapterTitle": "第56讲 立体几何解答题",
          "nodeTitle": "1 题型一：非常规空间几何体为载体"
        },
        "dim1_prerequisites": {
          "textbookRef": "人教A版必修第二册第八章《立体几何初步》：§8.1《基本立体图形》（棱台），§8.3.1《柱体、锥体、台体的表面积与体积》。侧面面积用初中梯形面积公式，轴截面计算用勾股定理。",
          "formulas": [
            {
              "name": "直角三角形的勾股定理",
              "formula": "$c^2=x^2+y^2$",
              "meaning": "$x,y$ 是夹着直角的两条边，在图中可分别看作水平退距和竖直高度；$c$ 是直角对面的斜边，也是三边中最长的一条。这里取侧面梯形的高为 $c$，不是取侧棱。",
              "whenToUse": "只要题目给了高度和水平退距，或者给了斜长要反求高度，你就先画出直角三角形，再套这个公式。"
            },
            {
              "name": "梯形面积公式",
              "formula": "$A=\\dfrac{(a+b)d}{2}$",
              "meaning": "$a,b$ 是同一个梯形中互相平行的两条边的长度；本题上边 $a=2$，下边 $b=6$ 更长。$d$ 是在梯形面内量出的两条平行边的垂直距离，$A$ 是这一整块梯形的面积。",
              "whenToUse": "只要要求一块梯形侧板的面积，你就用两条平行边长度的和乘面内的高，再除以二。"
            },
            {
              "name": "棱台体积公式",
              "formula": "$V=\\dfrac{H}{3}\\left(S_1+\\sqrt{S_1S_2}+S_2\\right)$",
              "meaning": "$S_1,S_2$ 分别是上、下底面的面积，不是边长，本题下底面积 $S_2$ 更大。$H$ 是沿垂直于底面的方向量出的两底面距离，不是斜长；$V$ 是内部空间的体积。",
              "whenToUse": "只要题目要求【棱台的体积】，你就先算两个底面积，再拿竖直高度套这个公式。"
            }
          ],
          "derivations": [
            {
              "title": "为什么水平退距不是两底边长之差",
              "explanation": "通过两底面中心和一组对应底边中点切开。下底面中心到边中点的距离是半边长，即 $6\\div2=3$；上底面相应距离是 $2\\div2=1$。两中心在同一条竖直线上，两中点位于它的同一侧。把上中点竖直投影到下底面，投影点离下底面中心仍是 $1$，所以投影点到下中点的距离是 $3-1=2$。"
            },
            {
              "title": "为什么这个斜长就是侧面梯形的高",
              "explanation": "在一块侧面梯形内，从上底边中点向下底边引垂线。由于两底边方向一致、关于各自中点对称，且两底边中点都在同一个垂直于这两条边的轴截面内，这条垂线恰好落到下底边中点。设中点连线长为 $d$。在轴截面中，这条线与长为 $h$ 的竖直边、长为 $2$ 的水平边组成直角三角形，故 $d^2=h^2+2^2=h^2+4$。因 $d>0$，开平方得 $d=\\sqrt{h^2+4}$。"
            }
          ],
          "warmupQuestion": {
            "title": "代入一次就能算",
            "stem": "一个正四棱台的侧面是梯形，两条平行边长分别为 $2$ dm 和 $6$ dm，侧面梯形的高为 $3$ dm。求这一块侧面的面积。",
            "answer": "第一步，把 $a=2$、$b=6$、$d=3$ 代入，得 $A=\\dfrac{(2+6)\\times3}{2}$。第二步，先算括号 $2+6=8$，再算 $8\\times3=24$。第三步，$24\\div2=12$，所以面积是 $12\\,\\mathrm{dm}^2$。"
          }
        },
        "dim2_decoding": {
          "items": [
            {
              "cue": "上底面和四个侧面均使用透光板，下底面不用",
              "type": "显性条件",
              "translation": "实测量是上底面积加四块全等侧板面积，不是棱台全面积。",
              "reflex": "先列面积清单：上底算一次，侧面算四次，下底不算。"
            },
            {
              "cue": "两底面同轴，对应边方向一致",
              "type": "隐性条件",
              "translation": "对应边的中点可放在同一轴截面内，水平退距为 $6/2-2/2=2$，不是 $6-2$。",
              "reflex": "先在截面上画出两条中心到边中点的线段，再相减。"
            },
            {
              "cue": "实测面积反求高度，并说明唯一",
              "type": "设问转化",
              "translation": "先从实测面积反解斜高 $d$，再由 $h^2=d^2-4$ 求正高度；要验证 $d>2$。",
              "reflex": "开平方前先核对数据能否形成非退化棱台，最后只保留正根。"
            }
          ],
          "goalTranslation": "把实测透光板面积换成一个确定的面内斜高，再把斜高换成唯一的正高度。"
        },
        "dim3_motherModel": {
          "modelName": "正棱台覆盖面积—斜高—竖直高度逆推模型",
          "recognitionFeatures": [
            "上下底相似且同轴，侧面为全等梯形。",
            "题目给的是部分覆盖面积，不一定是全面积。",
            "目标是从面积反定结构尺寸，并检验尺寸是否实际可行。"
          ],
          "mnemonic": "数清面，扣底板；求斜高，转直高；验正根，再求量。"
        },
        "dim4_multiSolution": {
          "standardMethod": {
            "title": "轴截面建模后反解",
            "coreIdea": "先求单侧退距，写出斜高与竖直高度的勾股关系；再逐块计面积得到 $S=4+16\\sqrt{h^2+4}$（按平方分米计），代入实测值并检验正根。",
            "applicableScene": "题目分设表达式与给定测量值反求实际尺寸，且要求把几何关系写清楚。"
          },
          "shortcutMethod": {
            "title": "展开侧板，先读出斜高",
            "geometricInsight": "四块全等梯形的面积都是平均底边长乘斜高，合计为 $4\\times4$ 倍斜高。",
            "fastPath": "按题设单位，先扣上底得侧面积 $32\\sqrt5$，直接除以 $16$ 得 $d=2\\sqrt5$。再用 $h=\\sqrt{d^2-2^2}=4$。",
            "boundaryWarning": "平均周长乘同一个斜高，要求所有侧面具有相同的面内高。不能用它直接处理不同斜高的偏斜棱台；本题还须核对侧面积严格大于 $32\\,\\mathrm{dm}^2$，等于该值时只能得到退化的零高度。"
          }
        },
        "dim5_standardSolution": {
          "diagramSvg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 560 320\" width=\"560\" height=\"320\" role=\"img\" aria-label=\"正四棱台轴截面\"><path d=\"M130 260L230 60H330L430 260Z\" fill=\"#eff6ff\" stroke=\"#475569\" stroke-width=\"2\"/><path d=\"M330 60V260H430Z\" fill=\"#ffedd5\"/><path d=\"M280 60V260\" stroke=\"#64748b\" stroke-width=\"2\" stroke-dasharray=\"6 5\"/><path d=\"M330 60V260H430\" fill=\"none\" stroke=\"#c2410c\" stroke-width=\"2\"/><path d=\"M330 60L430 260\" stroke=\"#1d4ed8\" stroke-width=\"4\"/><path d=\"M330 248H342V260\" fill=\"none\" stroke=\"#c2410c\" stroke-width=\"2\"/><g fill=\"#0f172a\" font-family=\"sans-serif\" font-size=\"17\"><text x=\"269\" y=\"47\">O′</text><text x=\"327\" y=\"47\">N</text><text x=\"274\" y=\"284\">O</text><text x=\"324\" y=\"284\">P</text><text x=\"426\" y=\"284\">M</text><text x=\"298\" y=\"82\">1</text><text x=\"302\" y=\"249\">1</text><text x=\"374\" y=\"250\">2</text><text x=\"342\" y=\"175\">h</text><text x=\"394\" y=\"170\">MN</text></g></svg>",
          "diagramCaption": "过两底中心及一组对应边中点的轴截面，按所求高度 $4$ dm 等比绘制。右侧直角三角形给出 $NP=h$、$PM=2$；蓝线是侧面梯形的高，不是侧棱。",
          "legend": [
            {
              "color": "#1d4ed8",
              "label": "侧面斜高"
            },
            {
              "color": "#c2410c",
              "label": "竖直高度与水平退距"
            },
            {
              "color": "#64748b",
              "label": "棱台的中心轴"
            }
          ],
          "totalScore": "12分",
          "steps": [
            {
              "partLabel": "（1）",
              "stepTitle": "作轴截面，确定斜高",
              "content": "设 $M,N$ 分别为下、上底面一组对应边的中点，$O,O'$ 为两底面中心。平面 $MNOO'$ 垂直于对应底边的方向，因而侧面内的 $MN$ 垂直于两条底边，是侧面梯形的高。过 $N$ 向下底面作垂线，垂足为 $P$，则 $P$ 在 $OM$ 上，$OP=O'N=1$，$OM=3$，所以 $PM=3-1=2$。又 $NP=h$，故 $MN=\\sqrt{h^2+2^2}=\\sqrt{h^2+4}$（dm）。",
              "scoreTag": "3分",
              "scoringPoint": "说明中点连线是梯形的高，求出水平退距和斜高。"
            },
            {
              "partLabel": "（1）",
              "stepTitle": "按覆盖范围建立面积式",
              "content": "以下面积数值均按平方分米计。一块侧板的面积为 $\\dfrac{6+2}{2}MN=4\\sqrt{h^2+4}$，四块合计 $16\\sqrt{h^2+4}$。上底面积为 $2^2=4$，下底不计，所以 $S=4+16\\sqrt{h^2+4}$。",
              "scoreTag": "3分",
              "scoringPoint": "算出单块侧面积，只加上底和四个侧面。"
            },
            {
              "partLabel": "（2）",
              "stepTitle": "反解高度并验证唯一性",
              "content": "由 $4+16\\sqrt{h^2+4}=4+32\\sqrt5$，两边减去 $4$ 再除以 $16$，得 $\\sqrt{h^2+4}=2\\sqrt5$。两边均非负，平方得 $h^2+4=20$，所以 $h^2=16$。因 $h>0$，只能取 $h=4$。回代有 $\\sqrt{4^2+4}=\\sqrt{20}=2\\sqrt5$，满足原式，故高度存在且唯一。",
              "scoreTag": "3分",
              "scoringPoint": "正确反解，验正根并回代确认存在性。"
            },
            {
              "partLabel": "（2）",
              "stepTitle": "代入棱台体积公式",
              "content": "上、下底面积分别为 $4$ 和 $36$ 平方分米，竖直高度为 $4$ dm。因此 $V=\\dfrac43(4+\\sqrt{4\\times36}+36)=\\dfrac43(4+12+36)=\\dfrac{208}{3}\\,\\mathrm{dm}^3$。",
              "scoreTag": "3分",
              "scoringPoint": "用两底面积和竖直高度求出体积。"
            }
          ]
        },
        "dim6_trapsAndChecks": {
          "traps": [
            {
              "trapTitle": "把透光面积当成全面积",
              "wrongReason": "看到封闭展罩就把下底也计入透光板，混淆了结构范围和材料范围。",
              "selfCheckAction": "按面核对：上底一次、侧面四次、下底零次。"
            },
            {
              "trapTitle": "把退距、斜高和侧棱混为一谈",
              "wrongReason": "直接用两底边长差 $4$，或连对应顶点求距离；两者都不是计算侧板面积所需的结构。",
              "selfCheckAction": "检查截面穿的是边中点而非顶点；沿同一侧从中心量出 $3$ 和 $1$，相减得 $2$。"
            },
            {
              "trapTitle": "面积达到下界就判定有解",
              "wrongReason": "由 $d=2$ 只能得到 $h=0$，不是题设中的棱台；若不检验，还可能误把负根当成另一高度。",
              "selfCheckAction": "先验 $S>36\\,\\mathrm{dm}^2$ 等价于 $d>2$，再只取正根并回代。"
            }
          ],
          "examChecklistMnemonic": "上加侧、底不算；退一边、差减半；斜过界、留正根；求体积、用直高。"
        },
        "dim7_literacyAndTrend": {
          "coreLiteracies": [
            {
              "name": "数学建模",
              "manifest": "把实际材料的覆盖范围翻译成面积方程，并用非退化条件限制解的取值。"
            },
            {
              "name": "直观想象",
              "manifest": "从空间棱台选出经过边中点的轴截面，在图中区分斜高、侧棱和竖直高度。"
            },
            {
              "name": "逻辑推理",
              "manifest": "由同轴结构确定单侧退距，反求后用正值条件和回代分别确认唯一性与存在性。"
            }
          ],
          "gaokaoTrend": "对接2024–2026新高考复习中的情境化与条件转化要求：载体可以是展罩、容器等非标准课本插图，但核心仍是识别几何结构、建立数量关系并解释结果。训练时宜把直接求面积延伸到由测量值反推尺寸，尤其要写清面积口径和退化边界；不把具体载体视作押题。"
        },
        "dim8_graphAndVariants": {
          "relatedNodes": [
            {
              "nodeId": "senior_math_c55_i7",
              "relationType": "前序基础",
              "chapterTitle": "第55讲 立体几何中的压轴小题",
              "nodeTitle": "7 题型七：立体几何装液体问题",
              "reason": "从前序立体几何小题练习寻找关键截面、把空间距离转成平面计算。"
            },
            {
              "nodeId": "senior_math_c56_i2",
              "relationType": "同级升维",
              "chapterTitle": "第56讲 立体几何解答题",
              "nodeTitle": "2 题型二：立体几何存在性问题",
              "reason": "迁移到同讲解答题训练：不能只凭图读距离，须写明垂直关系和关键线段的来源。"
            },
            {
              "nodeId": "senior_math_c56_i3",
              "relationType": "后续迁移",
              "chapterTitle": "第56讲 立体几何解答题",
              "nodeTitle": "3 题型三：立体几何折叠问题",
              "reason": "进一步向综合压轴题型迁移拔高"
            }
          ],
          "variantQuestion": {
            "sourceNote": "原创同源变式：把精确面积换成面积预算，检验区间与边界。",
            "stem": "仍制作题中的展罩。若透光板面积预算不超过 $52\\,\\mathrm{dm}^2$，求所有可行高度，并求最大空间体积。",
            "hint": "把“不超过”写成面积不等式，保留 $h>0$；两底面积固定时，体积随高度增加。",
            "answer": "由 $4+16\\sqrt{h^2+4}\\le52$，得 $16\\sqrt{h^2+4}\\le48$，即 $\\sqrt{h^2+4}\\le3$。两边非负，平方得 $h^2+4\\le9$，即 $h^2\\le5$。结合 $h>0$，得 $0<h\\le\\sqrt5$。最大高度 $\\sqrt5$ 代回时面积恰为 $52\\,\\mathrm{dm}^2$，可以取到。两底面积固定，$V=\\dfrac h3(4+12+36)=\\dfrac{52h}{3}$，所以最大体积为 $\\dfrac{52\\sqrt5}{3}\\,\\mathrm{dm}^3$。"
          }
        },
        "dim9_masterNote": {
          "noteTitle": "正棱台：从板材反求高度",
          "coreModel": "透光面积扣除上底，先求斜高，再反定竖直高度。",
          "goldenFormulas": "令两底边长为 $a,b$，斜高为 $d$，则 $d^2=h^2+(b-a)^2/4$，四侧总面积为 $2(a+b)d$。",
          "pitfallMnemonic": "先点面，再量半；斜转直，验边界。",
          "noteMarkdown": "**核心模型**：遇到展罩用料反求高度，先圈出实际覆盖的面；本题只算上底和四块侧板，别把封闭误读成六面都用同种材料。\n**黄金公式/通法**：沿对应边中点作轴截面，单侧退距是两底边长差的一半。先扣上底，再把侧面积除以两底周长的平均值，得到斜高，最后用勾股求竖直高度。\n**考场避坑口诀**：边中点，不连顶点；斜高要大于退距，等号只给零高度；取正根并回代，算体积用直高。"
        }
      },
      "diagramSvg": "",
      "imageUrl": "",
      "sourceFileName": "2025–2026新高考母题精编·考点消灯教研组",
      "reviewStatus": "approved"
    }
  },
  {
    "page": 7,
    "subjectKey": "en",
    "pageTitle": "英语五维精读 · 高考阅读理解实战拆解",
    "badge": "第07面 · 艺术主题真题精研",
    "item": {
      "qId": "qb_en24jy_01_fp_dc33d",
      "stage": "senior",
      "subjectKey": "en",
      "subjectLabel": "英语",
      "chapterTitle": "第六章 专题",
      "manualNodeId": "senior_en_c36_i1",
      "manualNodeTitle": "题型1：阅读理解应用文",
      "difficulty": "基础",
      "questionType": "选择",
      "stem": "阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。\nEach ARTS FIRST festival is a unique annual celebration of the Harvard community's artistic creativity. We invite you to join us for the coming ARTS FIRST. We look forward to welcoming you as we showcase the creativity of the Harvard arts community through performances, art exhibitions and art-making activities. The festival is a public event for Harvard and community members of all ages.\nLight Awash in Watercolor\nLearn about the materials and qualities of watercolor paint with experts from the Harvard Art Museums Materials Lab. Try your hand at some of the painting tricks used by artists whose works will be in the upcoming exhibition of American Watercolors 1880-1990: Into the Light.\nSpineless Artists: Invertebrate Creativity\nFrom webs to cocoons, invertebrates (无脊椎动物) create some of nature's most delicate and beautiful designs. Join Javier Marin from the Harvard Museum of Natural History to learn how insects and other invertebrates dance, inspire fashion and create art, while making your own spineless artists out of craft (手工艺) materials.\nWheel Throwing\nJoin instructors from the Ceramics Program and great potters from Quincy, Cabot and Mather Houses for demonstrations using the potter's wheel. Then create your own masterpiece!\nKnitting and Pom-Pom Making\nJoin the Harvard Undergraduate Knitting Circle to make pom-poms and tassels out of thread, or pick up a pair of needles and learn to knit (编织).\n\n21. What do we know about ARTS FIRST?\nA. It is an exhibition of oil paintings.\nB. It offers art courses for all ages.\nC. It presents recreational activities.\nD. It is a major tourist attraction.\n\n22. Which program will you join if you're interested in drawing pictures?\nA. Light Awash in Watercolor.\nB. Spineless Artists: Invertebrate Creativity.\nC. Wheel Throwing.\nD. Knitting and Pom-Pom Making.\n\n23. What can you do together with Javier Marin?\nA. Practice a traditional dance.\nB. Make handcrafts.\nC Visit a local museum.\nD. Feed invertebrates.",
      "options": [],
      "answer": "21. C  22. A  23. B",
      "analysis": "【第一部分：逐题答案与正误全析】\n【逐题答案与选项全析】\n21. ①**正确答案**：C\n②**为什么选这个答案**：根据文章第一段中的原话\"We look forward to welcoming you as we showcase the creativity of the Harvard arts community through performances, art exhibitions and art-making activities.\"，以及下文的四个小标题\"Light Awash in Watercolor\"、\"Spineless Artists: Invertebrate Creativity\"、\"Wheel Throwing\"和\"Knitting and Pom-Pom Making\"可知，ARTS FIRST是提供娱乐活动的。因此，选项C\"它呈现娱乐活动\"是正确的。\n③**为什么不选其他选项**：选项A\"它是油画展览\"属于无中生有，因为文章中没有提到油画展览。选项B\"它为所有年龄段提供艺术课程\"过度推断，因为虽然文章提到活动适合所有年龄段，但并没有明确说明提供艺术课程。选项D\"它是主要旅游景点\"属于过度推断，因为文章中没有提到它是主要旅游景点。\n\n22. ①**正确答案**：A\n②**为什么选这个答案**：根据文章\"Light Awash in Watercolor\"部分中的原话\"Learn about the materials and qualities of watercolor paint with experts from the Harvard Art Museums Materials Lab. Try your hand at some of the painting tricks used by artists whose works will be in the upcoming exhibition of American Watercolors 1880-1990: Into the Light.\"可知，如果对画画感兴趣，可以参加Light Awash in Watercolor。因此，选项A是正确的。\n③**为什么不选其他选项**：选项B\"Spineless Artists: Invertebrate Creativity\"属于偷换概念，因为虽然这个活动涉及创造力，但它主要是关于无脊椎动物的创造力，而不是绘画。选项C\"Wheel Throwing\"和选项D\"Knitting and Pom-Pom Making\"属于张冠李戴，因为它们分别是关于陶瓷和编织的活动，而不是绘画。\n\n23. ①**正确答案**：B\n②**为什么选这个答案**：根据文章\"Spineless Artists: Invertebrate Creativity\"部分中的原话\"Join Javier Marin from the Harvard Museum of Natural History to learn how insects and other invertebrates dance, inspire fashion and create art, while making your own spineless artists out of craft materials.\"可知，参与者能跟Javier Marin一起进行手工制作。因此，选项B是正确的。\n③**为什么不选其他选项**：选项A\"练习传统舞蹈\"属于无中生有，因为文章中没有提到练习传统舞蹈。选项C\"参观当地博物馆\"属于过度推断，因为虽然Javier Marin来自哈佛自然历史博物馆，但活动本身并不是参观博物馆。选项D\"喂养无脊椎动物\"属于张冠李戴，因为文章中没有提到喂养无脊椎动物。\n\n【第二部分：语篇深度精读拓展】\n【全篇逐句对照翻译】\n① Each ARTS FIRST festival is a unique annual celebration of the Harvard community's artistic creativity.\n中文：每个ARTS FIRST节日都是哈佛社区艺术创造力的独特年度庆祝活动。\n\n② We invite you to join us for the coming ARTS FIRST.\n中文：我们邀请您加入即将到来的ARTS FIRST。\n\n③ We look forward to welcoming you as we showcase the creativity of the Harvard arts community through performances, art exhibitions and art-making activities.\n中文：我们期待着您的到来，我们将通过表演、艺术展览和艺术创作活动来展示哈佛艺术界的创造力。\n\n④ The festival is a public event for Harvard and community members of all ages.\n中文：该节日是哈佛和社区所有年龄段成员的公共活动。\n\n⑤ Learn about the materials and qualities of watercolor paint with experts from the Harvard Art Museums Materials Lab.\n中文：与哈佛艺术博物馆材料实验室的专家一起了解水彩颜料的材料和质量。\n\n⑥ Try your hand at some of the painting tricks used by artists whose works will be in the upcoming exhibition of American Watercolors 1880-1990: Into the Light.\n中文：尝试一下艺术家们使用的一些绘画技巧，他们的作品将在即将到来的“1880-1990年美国水彩画：进入光”展览中展出。\n\n⑦ From webs to cocoons, invertebrates create some of nature's most delicate and beautiful designs.\n中文：从蛛网到茧，无脊椎动物创造了一些自然界中最精致和美丽的设计。\n\n⑧ Join Javier Marin from the Harvard Museum of Natural History to learn how insects and other invertebrates dance, inspire fashion and create art, while making your own spineless artists out of craft materials.\n中文：和哈佛自然历史博物馆的Javier Marin一起学习昆虫和其他无脊椎动物是如何跳舞、启发时尚和创造艺术的，同时用手工材料制作你自己的无脊椎艺术家。\n\n⑨ Join instructors from the Ceramics Program and great potters from Quincy, Cabot and Mather Houses for demonstrations using the potter's wheel.\n中文：加入陶瓷课程的讲师和来自昆西、卡博特和马瑟住宅的优秀陶工，参加使用陶轮的演示。\n\n⑩ Then create your own masterpiece!\n中文：然后创造你自己的杰作！\n\n⑪ Join the Harvard Undergraduate Knitting Circle to make pom-poms and tassels out of thread, or pick up a pair of needles and learn to knit.\n中文：加入哈佛大学生编织圈，用线制作毛绒球和流苏，或拿起一双针头学习编织。\n\n【逐句语法结构详细剖析】\n① Each ARTS FIRST festival is a unique annual celebration of the Harvard community's artistic creativity.\n- 句子主干：Each ARTS FIRST festival（主语）+ is（谓语）+ a unique annual celebration（表语）\n- 修饰成分：of the Harvard community's artistic creativity（定语，修饰celebration）\n\n② We invite you to join us for the coming ARTS FIRST.\n- 句子主干：We（主语）+ invite（谓语）+ you（宾语）\n- 修饰成分：to join us for the coming ARTS FIRST（不定式短语，作invite的宾语补足语）\n\n③ We look forward to welcoming you as we showcase the creativity of the Harvard arts community through performances, art exhibitions and art-making activities.\n- 句子主干：We（主语）+ look forward（谓语）+ to welcoming you（宾语）\n- 修饰成分：as we showcase...（状语从句，修饰look forward）\n\n④ The festival is a public event for Harvard and community members of all ages.\n- 句子主干：The festival（主语）+ is（谓语）+ a public event（表语）\n- 修饰成分：for Harvard and community members of all ages（定语，修饰event）\n\n⑤ Learn about the materials and qualities of watercolor paint with experts from the Harvard Art Museums Materials Lab.\n- 句子主干：Learn（谓语）+ about the materials and qualities of watercolor paint（宾语）\n- 修饰成分：with experts from the Harvard Art Museums Materials Lab（介词短语，修饰Learn）\n\n⑥ Try your hand at some of the painting tricks used by artists whose works will be in the upcoming exhibition of American Watercolors 1880-1990: Into the Light.\n- 句子主干：Try（谓语）+ your hand（宾语）+ at some of the painting tricks（宾语补足语）\n- 修饰成分：used by artists...（定语从句，修饰tricks）\n\n⑦ From webs to cocoons, invertebrates create some of nature's most delicate and beautiful designs.\n- 句子主干：invertebrates（主语）+ create（谓语）+ some of nature's most delicate and beautiful designs（宾语）\n- 修饰成分：From webs to cocoons（介词短语，修饰create）\n\n⑧ Join Javier Marin from the Harvard Museum of Natural History to learn how insects and other invertebrates dance, inspire fashion and create art, while making your own spineless artists out of craft materials.\n- 句子主干：Join（谓语）+ Javier Marin（宾语）+ to learn...（不定式短语，作Join的宾语补足语）\n- 修饰成分：from the Harvard Museum of Natural History（定语，修饰Javier Marin）\n\n⑨ Join instructors from the Ceramics Program and great potters from Quincy, Cabot and Mather Houses for demonstrations using the potter's wheel.\n- 句子主干：Join（谓语）+ instructors（宾语）+ for demonstrations（宾语补足语）\n- 修饰成分：from the Ceramics Program and great potters from Quincy, Cabot and Mather Houses（定语，修饰instructors）\n\n⑩ Then create your own masterpiece!\n- 句子主干：create（谓语）+ your own masterpiece（宾语）\n- 修饰成分：Then（副词，修饰create）\n\n⑪ Join the Harvard Undergraduate Knitting Circle to make pom-poms and tassels out of thread, or pick up a pair of needles and learn to knit.\n- 句子主干：Join（谓语）+ the Harvard Undergraduate Knitting Circle（宾语）+ to make...（不定式短语，作Join的宾语补足语）\n- 修饰成分：to make pom-poms and tassels out of thread（不定式短语，作Join的宾语补足语）\n\n【超初中词汇列表精讲】\n| 单词 | 音标 | 词性 | 本篇中文释义 | 延伸扩展 |\n| --- | --- | --- | --- | --- |\n| unique | /juːˈniːk/ | 形容词 | 独特的 | 同根词：uniqueness（独特性），近义词：special、exclusive |\n| annual | /ˈænjuəl/ | 形容词 | 每年的 | 同根词：annually（每年），近义词：yearly |\n| celebration | /sɛlɪˈbreɪʃən/ | 名词 | 庆祝 | 同根词：celebrate（庆祝），近义词：party、festival |\n| creativity | /krɪˈeɪtɪvɪti/ | 名词 | 创造力 | 同根词：creative（创造性的），近义词：imagination、innovation |\n| showcase | /ˈʃoʊkeɪs/ | 动词 | 展示 | 同根词：showcase（展柜），近义词：display、exhibit |\n| performances | /pərˈfɔrmənsɪz/ | 名词 | 表演 | 同根词：perform（表演），近义词：shows、concerts |\n| exhibitions | /ˌɛksɪˈbɪʃənz/ | 名词 | 展览 | 同根词：exhibit（展出），近义词：displays、shows |\n| activities | /ækˈtɪvɪtiz/ | 名词 | 活动 | 同根词：active（活跃的），近义词：events、programs |\n| watercolor | /ˈwɔtərkʌlər/ | 名词 | 水彩画 | 同根词：watercolor（水彩颜料），近义词：painting、drawing |\n| experts | /ˈɛkspərts/ | 名词 | 专家 | 同根词：expert（专家的），近义词：professionals、specialists |\n| materials | /məˈtɪriəlz/ | 名词 | 材料 | 同根词：material（材料的），近义词：resources、supplies |\n| qualities | /ˈkwɒlɪtiz/ | 名词 | 质量 | 同根词：quality（质量的），近义词：characteristics、properties |\n| invertebrates | /ɪnˈvərtɪbrɪts/ | 名词 | 无脊椎动物 | 同根词：invertebrate（无脊椎的），近义词：animals、creatures |\n| delicate | /ˈdɛlɪkət/ | 形容词 | 精致的 | 同根词：delicacy（精致），近义词：dainty、fragile |\n| beautiful | /ˈbjuːtɪfʊl/ | 形容词 | 美丽的 | 同根词：beauty（美），近义词：lovely、gorgeous |\n| designs | /dɪˈzaɪnz/ | 名词 | 设计 | 同根词：design（设计），近义词：patterns、styles |\n| inspire | /ɪnˈspaɪər/ | 动词 | 启发 | 同根词：inspiration（灵感），近义词：motivate、stimulate |\n| fashion | /ˈfæʃən/ | 名词 | 时尚 | 同根词：fashionable（时尚的），近义词：style、trend |\n| create | /krɪˈeɪt/ | 动词 | 创造 | 同根词：creation（创造），近义词：make、produce |\n| art | /ɑrt/ | 名词 | 艺术 | 同根词：artistic（艺术的），近义词：craft、design |\n| demonstrations | /ˌdɛmənˈstreɪʃənz/ | 名词 | 示范 | 同根词：demonstrate（示范），近义词：shows、exhibitions |\n| masterpiece | /ˈmɑːstərpiːs/ | 名词 | 杰作 | 同根词：master（大师），近义词：work、creation |\n\n【本篇重点语法点专题精讲】\n1. 非谓语动词作定语：在文章中，“showcase the creativity of the Harvard arts community through performances, art exhibitions and art-making activities”中，作定语的“showcase”是非谓语动词，表示主语“we”对哈佛艺术界的创造力的展示。\n判断口诀：非谓语动词作定语时，通常用来描述主语的状态或特征。\n2. 关系代词：在文章中，“whose works will be in the upcoming exhibition of American Watercolors 1880-1990: Into the Light”中，关系代词“whose”用来连接两个句子，表示前面提到的“artists”。\n判断口诀：关系代词用来连接两个句子，表示某人或某物的属性或特征。\n3. 虚拟语气：在文章中，没有明显的虚拟语气例子，但在某些情况下，可能会出现虚拟语气的用法，例如：“we wish to showcase the creativity of the Harvard arts community”中，虚拟语气用来表示愿望或假设。\n判断口诀：虚拟语气用来表示愿望、假设或条件，通常用“wish”、“would”或“could”等词来引导。\n4. 时态语态呼应：在文章中，时态语态呼应的例子是：“we look forward to welcoming you as we showcase the creativity of the Harvard arts community”中，时态是未来时，语态是主动语态。\n判断口诀：时态语态呼应时，需要注意时态和语态的一致性，确保句子中的动词和时态、语态保持一致。\n\n【高考实战解题策略】\n1. 仔细阅读题目和选项：在解题时，需要仔细阅读题目和选项，了解题目的要求和选项的内容。\n2. 分析文章结构：分析文章的结构，了解文章的主要内容和作者的意图。\n3. 确定关键词和短语：确定文章中的关键词和短语，了解它们的含义和在文章中的作用。\n4. 判断口诀：使用判断口诀来判断某些语法或词汇的用法，确保解题的准确性。\n步骤：\n- 仔细阅读题目和选项\n- 分析文章结构\n- 确定关键词和短语\n- 使用判断口诀来判断某些语法或词汇的用法\n高危避坑提醒：\n- 注意时态和语态的一致性\n- 注意关系代词的用法\n- 注意非谓语动词的用法\n- 注意虚拟语气的用法",
      "enStudy": {
        "translation": "① Each ARTS FIRST festival is a unique annual celebration of the Harvard community's artistic creativity.\n中文：每个ARTS FIRST节日都是哈佛社区艺术创造力的独特年度庆祝活动。\n\n② We invite you to join us for the coming ARTS FIRST.\n中文：我们邀请您加入即将到来的ARTS FIRST。\n\n③ We look forward to welcoming you as we showcase the creativity of the Harvard arts community through performances, art exhibitions and art-making activities.\n中文：我们期待着您的到来，我们将通过表演、艺术展览和艺术创作活动来展示哈佛艺术界的创造力。\n\n④ The festival is a public event for Harvard and community members of all ages.\n中文：该节日是哈佛和社区所有年龄段成员的公共活动。\n\n⑤ Learn about the materials and qualities of watercolor paint with experts from the Harvard Art Museums Materials Lab.\n中文：与哈佛艺术博物馆材料实验室的专家一起了解水彩颜料的材料和质量。\n\n⑥ Try your hand at some of the painting tricks used by artists whose works will be in the upcoming exhibition of American Watercolors 1880-1990: Into the Light.\n中文：尝试一下艺术家们使用的一些绘画技巧，他们的作品将在即将到来的“1880-1990年美国水彩画：进入光”展览中展出。\n\n⑦ From webs to cocoons, invertebrates create some of nature's most delicate and beautiful designs.\n中文：从蛛网到茧，无脊椎动物创造了一些自然界中最精致和美丽的设计。\n\n⑧ Join Javier Marin from the Harvard Museum of Natural History to learn how insects and other invertebrates dance, inspire fashion and create art, while making your own spineless artists out of craft materials.\n中文：和哈佛自然历史博物馆的Javier Marin一起学习昆虫和其他无脊椎动物是如何跳舞、启发时尚和创造艺术的，同时用手工材料制作你自己的无脊椎艺术家。\n\n⑨ Join instructors from the Ceramics Program and great potters from Quincy, Cabot and Mather Houses for demonstrations using the potter's wheel.\n中文：加入陶瓷课程的讲师和来自昆西、卡博特和马瑟住宅的优秀陶工，参加使用陶轮的演示。\n\n⑩ Then create your own masterpiece!\n中文：然后创造你自己的杰作！\n\n⑪ Join the Harvard Undergraduate Knitting Circle to make pom-poms and tassels out of thread, or pick up a pair of needles and learn to knit.\n中文：加入哈佛大学生编织圈，用线制作毛绒球和流苏，或拿起一双针头学习编织。",
        "deepAnalysis": "【第一部分：逐题答案与正误全析】\n【逐题答案与选项全析】\n21. ①**正确答案**：C\n②**为什么选这个答案**：根据文章第一段中的原话\"We look forward to welcoming you as we showcase the creativity of the Harvard arts community through performances, art exhibitions and art-making activities.\"，以及下文的四个小标题\"Light Awash in Watercolor\"、\"Spineless Artists: Invertebrate Creativity\"、\"Wheel Throwing\"和\"Knitting and Pom-Pom Making\"可知，ARTS FIRST是提供娱乐活动的。因此，选项C\"它呈现娱乐活动\"是正确的。\n③**为什么不选其他选项**：选项A\"它是油画展览\"属于无中生有，因为文章中没有提到油画展览。选项B\"它为所有年龄段提供艺术课程\"过度推断，因为虽然文章提到活动适合所有年龄段，但并没有明确说明提供艺术课程。选项D\"它是主要旅游景点\"属于过度推断，因为文章中没有提到它是主要旅游景点。\n\n22. ①**正确答案**：A\n②**为什么选这个答案**：根据文章\"Light Awash in Watercolor\"部分中的原话\"Learn about the materials and qualities of watercolor paint with experts from the Harvard Art Museums Materials Lab. Try your hand at some of the painting tricks used by artists whose works will be in the upcoming exhibition of American Watercolors 1880-1990: Into the Light.\"可知，如果对画画感兴趣，可以参加Light Awash in Watercolor。因此，选项A是正确的。\n③**为什么不选其他选项**：选项B\"Spineless Artists: Invertebrate Creativity\"属于偷换概念，因为虽然这个活动涉及创造力，但它主要是关于无脊椎动物的创造力，而不是绘画。选项C\"Wheel Throwing\"和选项D\"Knitting and Pom-Pom Making\"属于张冠李戴，因为它们分别是关于陶瓷和编织的活动，而不是绘画。\n\n23. ①**正确答案**：B\n②**为什么选这个答案**：根据文章\"Spineless Artists: Invertebrate Creativity\"部分中的原话\"Join Javier Marin from the Harvard Museum of Natural History to learn how insects and other invertebrates dance, inspire fashion and create art, while making your own spineless artists out of craft materials.\"可知，参与者能跟Javier Marin一起进行手工制作。因此，选项B是正确的。\n③**为什么不选其他选项**：选项A\"练习传统舞蹈\"属于无中生有，因为文章中没有提到练习传统舞蹈。选项C\"参观当地博物馆\"属于过度推断，因为虽然Javier Marin来自哈佛自然历史博物馆，但活动本身并不是参观博物馆。选项D\"喂养无脊椎动物\"属于张冠李戴，因为文章中没有提到喂养无脊椎动物。\n\n【第二部分：语篇深度精读拓展】\n【全篇逐句对照翻译】\n① Each ARTS FIRST festival is a unique annual celebration of the Harvard community's artistic creativity.\n中文：每个ARTS FIRST节日都是哈佛社区艺术创造力的独特年度庆祝活动。\n\n② We invite you to join us for the coming ARTS FIRST.\n中文：我们邀请您加入即将到来的ARTS FIRST。\n\n③ We look forward to welcoming you as we showcase the creativity of the Harvard arts community through performances, art exhibitions and art-making activities.\n中文：我们期待着您的到来，我们将通过表演、艺术展览和艺术创作活动来展示哈佛艺术界的创造力。\n\n④ The festival is a public event for Harvard and community members of all ages.\n中文：该节日是哈佛和社区所有年龄段成员的公共活动。\n\n⑤ Learn about the materials and qualities of watercolor paint with experts from the Harvard Art Museums Materials Lab.\n中文：与哈佛艺术博物馆材料实验室的专家一起了解水彩颜料的材料和质量。\n\n⑥ Try your hand at some of the painting tricks used by artists whose works will be in the upcoming exhibition of American Watercolors 1880-1990: Into the Light.\n中文：尝试一下艺术家们使用的一些绘画技巧，他们的作品将在即将到来的“1880-1990年美国水彩画：进入光”展览中展出。\n\n⑦ From webs to cocoons, invertebrates create some of nature's most delicate and beautiful designs.\n中文：从蛛网到茧，无脊椎动物创造了一些自然界中最精致和美丽的设计。\n\n⑧ Join Javier Marin from the Harvard Museum of Natural History to learn how insects and other invertebrates dance, inspire fashion and create art, while making your own spineless artists out of craft materials.\n中文：和哈佛自然历史博物馆的Javier Marin一起学习昆虫和其他无脊椎动物是如何跳舞、启发时尚和创造艺术的，同时用手工材料制作你自己的无脊椎艺术家。\n\n⑨ Join instructors from the Ceramics Program and great potters from Quincy, Cabot and Mather Houses for demonstrations using the potter's wheel.\n中文：加入陶瓷课程的讲师和来自昆西、卡博特和马瑟住宅的优秀陶工，参加使用陶轮的演示。\n\n⑩ Then create your own masterpiece!\n中文：然后创造你自己的杰作！\n\n⑪ Join the Harvard Undergraduate Knitting Circle to make pom-poms and tassels out of thread, or pick up a pair of needles and learn to knit.\n中文：加入哈佛大学生编织圈，用线制作毛绒球和流苏，或拿起一双针头学习编织。\n\n【逐句语法结构详细剖析】\n① Each ARTS FIRST festival is a unique annual celebration of the Harvard community's artistic creativity.\n- 句子主干：Each ARTS FIRST festival（主语）+ is（谓语）+ a unique annual celebration（表语）\n- 修饰成分：of the Harvard community's artistic creativity（定语，修饰celebration）\n\n② We invite you to join us for the coming ARTS FIRST.\n- 句子主干：We（主语）+ invite（谓语）+ you（宾语）\n- 修饰成分：to join us for the coming ARTS FIRST（不定式短语，作invite的宾语补足语）\n\n③ We look forward to welcoming you as we showcase the creativity of the Harvard arts community through performances, art exhibitions and art-making activities.\n- 句子主干：We（主语）+ look forward（谓语）+ to welcoming you（宾语）\n- 修饰成分：as we showcase...（状语从句，修饰look forward）\n\n④ The festival is a public event for Harvard and community members of all ages.\n- 句子主干：The festival（主语）+ is（谓语）+ a public event（表语）\n- 修饰成分：for Harvard and community members of all ages（定语，修饰event）\n\n⑤ Learn about the materials and qualities of watercolor paint with experts from the Harvard Art Museums Materials Lab.\n- 句子主干：Learn（谓语）+ about the materials and qualities of watercolor paint（宾语）\n- 修饰成分：with experts from the Harvard Art Museums Materials Lab（介词短语，修饰Learn）\n\n⑥ Try your hand at some of the painting tricks used by artists whose works will be in the upcoming exhibition of American Watercolors 1880-1990: Into the Light.\n- 句子主干：Try（谓语）+ your hand（宾语）+ at some of the painting tricks（宾语补足语）\n- 修饰成分：used by artists...（定语从句，修饰tricks）\n\n⑦ From webs to cocoons, invertebrates create some of nature's most delicate and beautiful designs.\n- 句子主干：invertebrates（主语）+ create（谓语）+ some of nature's most delicate and beautiful designs（宾语）\n- 修饰成分：From webs to cocoons（介词短语，修饰create）\n\n⑧ Join Javier Marin from the Harvard Museum of Natural History to learn how insects and other invertebrates dance, inspire fashion and create art, while making your own spineless artists out of craft materials.\n- 句子主干：Join（谓语）+ Javier Marin（宾语）+ to learn...（不定式短语，作Join的宾语补足语）\n- 修饰成分：from the Harvard Museum of Natural History（定语，修饰Javier Marin）\n\n⑨ Join instructors from the Ceramics Program and great potters from Quincy, Cabot and Mather Houses for demonstrations using the potter's wheel.\n- 句子主干：Join（谓语）+ instructors（宾语）+ for demonstrations（宾语补足语）\n- 修饰成分：from the Ceramics Program and great potters from Quincy, Cabot and Mather Houses（定语，修饰instructors）\n\n⑩ Then create your own masterpiece!\n- 句子主干：create（谓语）+ your own masterpiece（宾语）\n- 修饰成分：Then（副词，修饰create）\n\n⑪ Join the Harvard Undergraduate Knitting Circle to make pom-poms and tassels out of thread, or pick up a pair of needles and learn to knit.\n- 句子主干：Join（谓语）+ the Harvard Undergraduate Knitting Circle（宾语）+ to make...（不定式短语，作Join的宾语补足语）\n- 修饰成分：to make pom-poms and tassels out of thread（不定式短语，作Join的宾语补足语）\n\n【超初中词汇列表精讲】\n| 单词 | 音标 | 词性 | 本篇中文释义 | 延伸扩展 |\n| --- | --- | --- | --- | --- |\n| unique | /juːˈniːk/ | 形容词 | 独特的 | 同根词：uniqueness（独特性），近义词：special、exclusive |\n| annual | /ˈænjuəl/ | 形容词 | 每年的 | 同根词：annually（每年），近义词：yearly |\n| celebration | /sɛlɪˈbreɪʃən/ | 名词 | 庆祝 | 同根词：celebrate（庆祝），近义词：party、festival |\n| creativity | /krɪˈeɪtɪvɪti/ | 名词 | 创造力 | 同根词：creative（创造性的），近义词：imagination、innovation |\n| showcase | /ˈʃoʊkeɪs/ | 动词 | 展示 | 同根词：showcase（展柜），近义词：display、exhibit |\n| performances | /pərˈfɔrmənsɪz/ | 名词 | 表演 | 同根词：perform（表演），近义词：shows、concerts |\n| exhibitions | /ˌɛksɪˈbɪʃənz/ | 名词 | 展览 | 同根词：exhibit（展出），近义词：displays、shows |\n| activities | /ækˈtɪvɪtiz/ | 名词 | 活动 | 同根词：active（活跃的），近义词：events、programs |\n| watercolor | /ˈwɔtərkʌlər/ | 名词 | 水彩画 | 同根词：watercolor（水彩颜料），近义词：painting、drawing |\n| experts | /ˈɛkspərts/ | 名词 | 专家 | 同根词：expert（专家的），近义词：professionals、specialists |\n| materials | /məˈtɪriəlz/ | 名词 | 材料 | 同根词：material（材料的），近义词：resources、supplies |\n| qualities | /ˈkwɒlɪtiz/ | 名词 | 质量 | 同根词：quality（质量的），近义词：characteristics、properties |\n| invertebrates | /ɪnˈvərtɪbrɪts/ | 名词 | 无脊椎动物 | 同根词：invertebrate（无脊椎的），近义词：animals、creatures |\n| delicate | /ˈdɛlɪkət/ | 形容词 | 精致的 | 同根词：delicacy（精致），近义词：dainty、fragile |\n| beautiful | /ˈbjuːtɪfʊl/ | 形容词 | 美丽的 | 同根词：beauty（美），近义词：lovely、gorgeous |\n| designs | /dɪˈzaɪnz/ | 名词 | 设计 | 同根词：design（设计），近义词：patterns、styles |\n| inspire | /ɪnˈspaɪər/ | 动词 | 启发 | 同根词：inspiration（灵感），近义词：motivate、stimulate |\n| fashion | /ˈfæʃən/ | 名词 | 时尚 | 同根词：fashionable（时尚的），近义词：style、trend |\n| create | /krɪˈeɪt/ | 动词 | 创造 | 同根词：creation（创造），近义词：make、produce |\n| art | /ɑrt/ | 名词 | 艺术 | 同根词：artistic（艺术的），近义词：craft、design |\n| demonstrations | /ˌdɛmənˈstreɪʃənz/ | 名词 | 示范 | 同根词：demonstrate（示范），近义词：shows、exhibitions |\n| masterpiece | /ˈmɑːstərpiːs/ | 名词 | 杰作 | 同根词：master（大师），近义词：work、creation |\n\n【本篇重点语法点专题精讲】\n1. 非谓语动词作定语：在文章中，“showcase the creativity of the Harvard arts community through performances, art exhibitions and art-making activities”中，作定语的“showcase”是非谓语动词，表示主语“we”对哈佛艺术界的创造力的展示。\n判断口诀：非谓语动词作定语时，通常用来描述主语的状态或特征。\n2. 关系代词：在文章中，“whose works will be in the upcoming exhibition of American Watercolors 1880-1990: Into the Light”中，关系代词“whose”用来连接两个句子，表示前面提到的“artists”。\n判断口诀：关系代词用来连接两个句子，表示某人或某物的属性或特征。\n3. 虚拟语气：在文章中，没有明显的虚拟语气例子，但在某些情况下，可能会出现虚拟语气的用法，例如：“we wish to showcase the creativity of the Harvard arts community”中，虚拟语气用来表示愿望或假设。\n判断口诀：虚拟语气用来表示愿望、假设或条件，通常用“wish”、“would”或“could”等词来引导。\n4. 时态语态呼应：在文章中，时态语态呼应的例子是：“we look forward to welcoming you as we showcase the creativity of the Harvard arts community”中，时态是未来时，语态是主动语态。\n判断口诀：时态语态呼应时，需要注意时态和语态的一致性，确保句子中的动词和时态、语态保持一致。\n\n【高考实战解题策略】\n1. 仔细阅读题目和选项：在解题时，需要仔细阅读题目和选项，了解题目的要求和选项的内容。\n2. 分析文章结构：分析文章的结构，了解文章的主要内容和作者的意图。\n3. 确定关键词和短语：确定文章中的关键词和短语，了解它们的含义和在文章中的作用。\n4. 判断口诀：使用判断口诀来判断某些语法或词汇的用法，确保解题的准确性。\n步骤：\n- 仔细阅读题目和选项\n- 分析文章结构\n- 确定关键词和短语\n- 使用判断口诀来判断某些语法或词汇的用法\n高危避坑提醒：\n- 注意时态和语态的一致性\n- 注意关系代词的用法\n- 注意非谓语动词的用法\n- 注意虚拟语气的用法",
        "vocabHandout": [
          {
            "word": "annual",
            "phoneticPosMeaning": "/ˈænjuəl/ adj. 每年的",
            "wordFamily": "annually, anniversary",
            "synonyms": "yearly, periodic",
            "confusable": "anniversary - annual",
            "etymology": "后缀 -al/-ic/-ous（形容词后缀）辅助拆词记忆",
            "polysemy": "注意在高考语篇中结合上下文搭配体会该词的语境引申义与情感色彩"
          },
          {
            "word": "celebration",
            "phoneticPosMeaning": "/ˌselɪˈbreɪʃən/ n. 庆祝",
            "wordFamily": "celebrate, celebratory",
            "synonyms": "party, festival",
            "confusable": "celebration - ceremony",
            "etymology": "后缀 -tion/-sion（抽象名词后缀）辅助拆词记忆",
            "polysemy": "注意在高考语篇中结合上下文搭配体会该词的语境引申义与情感色彩"
          },
          {
            "word": "creativity",
            "phoneticPosMeaning": "/ˌkriːeɪˈtɪvɪti/ n. 创造力",
            "wordFamily": "creative, creator",
            "synonyms": "imagination, innovation",
            "confusable": "creativity - productivity",
            "etymology": "后缀 -ity/-ness（性质状态名词后缀）辅助拆词记忆",
            "polysemy": "注意在高考语篇中结合上下文搭配体会该词的语境引申义与情感色彩"
          },
          {
            "word": "exhibition",
            "phoneticPosMeaning": "/ˌeksɪˈbɪʃən/ n. 展览",
            "wordFamily": "exhibit, exhibitor",
            "synonyms": "show, display",
            "confusable": "exhibition - exposition",
            "etymology": "前缀 ex-（表“向外/超出”） + 后缀 -tion/-sion（抽象名词后缀）辅助拆词记忆",
            "polysemy": "注意在高考语篇中结合上下文搭配体会该词的语境引申义与情感色彩"
          },
          {
            "word": "invertebrate",
            "phoneticPosMeaning": "/ˌɪnˈvɜːtɪbrɪt/ n. 无脊椎动物",
            "wordFamily": "invertebrate, vertebrate",
            "synonyms": "animal, creature",
            "confusable": "invertebrate - vertebrate",
            "etymology": "前缀 in-/im-（表“向内/否定”）辅助拆词记忆",
            "polysemy": "注意在高考语篇中结合上下文搭配体会该词的语境引申义与情感色彩"
          },
          {
            "word": "masterpiece",
            "phoneticPosMeaning": "/ˈmɑːstəpiːs/ n. 杰作",
            "wordFamily": "master, masterly",
            "synonyms": "work, creation",
            "confusable": "masterpiece - masterpiece",
            "etymology": "核心词根词块 “masterpiece”：建议结合语境例句与同根派生家族整体记忆",
            "polysemy": "注意在高考语篇中结合上下文搭配体会该词的语境引申义与情感色彩"
          },
          {
            "word": "recreational",
            "phoneticPosMeaning": "/ˌrekriːˈeɪʃənl/ adj. 娱乐的",
            "wordFamily": "recreate, recreation",
            "synonyms": "leisure, entertainment",
            "confusable": "recreational - professional",
            "etymology": "前缀 re-（表“重新/向回”） + 后缀 -al/-ic/-ous（形容词后缀）辅助拆词记忆",
            "polysemy": "注意在高考语篇中结合上下文搭配体会该词的语境引申义与情感色彩"
          },
          {
            "word": "showcase",
            "phoneticPosMeaning": "/ˈʃoʊkeɪs/ v. 展示",
            "wordFamily": "show, shower",
            "synonyms": "display, exhibit",
            "confusable": "showcase - show",
            "etymology": "核心词根词块 “showcase”：建议结合语境例句与同根派生家族整体记忆",
            "polysemy": "注意在高考语篇中结合上下文搭配体会该词的语境引申义与情感色彩"
          }
        ],
        "meta": {
          "year": "2024",
          "paperType": "全国甲卷",
          "paperTitle": "2024年普通高等学校招生全国统一考试（全国甲卷·英语）",
          "category": "阅读理解A篇·应用文",
          "genre": "应用文"
        },
        "questionAnalyses": [
          {
            "unitId": "q_21",
            "no": "21",
            "answer": "C",
            "locate": "见原文对应段落语境线索",
            "analysis": "根据文章第一段中的原话\"We look forward to welcoming you as we showcase the creativity of the Harvard arts community through performances, art exhibitions and art-making activities.\"，以及下文的四个小标题\"Light Awash in Watercolor\"、\"Spineless Artists: Invertebrate Creativity\"、\"Wheel Throwing\"和\"Knitting and Pom-Pom Making\"可知，ARTS FIRST是提供娱乐活动的。因此，选项C\"它呈现娱乐活动\"是正确的",
            "distractors": "选项A\"它是油画展览\"属于无中生有，因为文章中没有提到油画展览。选项B\"它为所有年龄段提供艺术课程\"过度推断，因为虽然文章提到活动适合所有年龄段，但并没有明确说明提供艺术课程。选项D\"它是主要旅游景点\"属于过度推断，因为文章中没有提到它是主要旅游景点",
            "strategy": "1. 仔细阅读题目和选项：在解题时，需要仔细阅读题目和选项，了解题目的要求和选项的内容。；2. 分析文章结构：分析文章的结构，了解文章的主要内容和作者的意图。"
          },
          {
            "unitId": "q_22",
            "no": "22",
            "answer": "A",
            "locate": "见原文对应段落语境线索",
            "analysis": "根据文章\"Light Awash in Watercolor\"部分中的原话\"Learn about the materials and qualities of watercolor paint with experts from the Harvard Art Museums Materials Lab. Try your hand at some of the painting tricks used by artists whose works will be in the upcoming exhibition of American Watercolors 1880-1990: Into the Light.\"可知，如果对画画感兴趣，可以参加Light Awash in Watercolor。因此，选项A是正确的",
            "distractors": "选项B\"Spineless Artists: Invertebrate Creativity\"属于偷换概念，因为虽然这个活动涉及创造力，但它主要是关于无脊椎动物的创造力，而不是绘画。选项C\"Wheel Throwing\"和选项D\"Knitting and Pom-Pom Making\"属于张冠李戴，因为它们分别是关于陶瓷和编织的活动，而不是绘画",
            "strategy": "1. 仔细阅读题目和选项：在解题时，需要仔细阅读题目和选项，了解题目的要求和选项的内容。；2. 分析文章结构：分析文章的结构，了解文章的主要内容和作者的意图。"
          },
          {
            "unitId": "q_23",
            "no": "23",
            "answer": "B",
            "locate": "见原文对应段落语境线索",
            "analysis": "根据文章\"Spineless Artists: Invertebrate Creativity\"部分中的原话\"Join Javier Marin from the Harvard Museum of Natural History to learn how insects and other invertebrates dance, inspire fashion and create art, while making your own spineless artists out of craft materials.\"可知，参与者能跟Javier Marin一起进行手工制作。因此，选项B是正确的",
            "distractors": "选项A\"练习传统舞蹈\"属于无中生有，因为文章中没有提到练习传统舞蹈。选项C\"参观当地博物馆\"属于过度推断，因为虽然Javier Marin来自哈佛自然历史博物馆，但活动本身并不是参观博物馆。选项D\"喂养无脊椎动物\"属于张冠李戴，因为文章中没有提到喂养无脊椎动物",
            "strategy": "1. 仔细阅读题目和选项：在解题时，需要仔细阅读题目和选项，了解题目的要求和选项的内容。；2. 分析文章结构：分析文章的结构，了解文章的主要内容和作者的意图。"
          }
        ],
        "paragraphPairs": [
          {
            "no": "①",
            "en": "Each ARTS FIRST festival is a unique annual celebration of the Harvard community's artistic creativity.",
            "cn": "每个ARTS FIRST节日都是哈佛社区艺术创造力的独特年度庆祝活动。"
          },
          {
            "no": "②",
            "en": "We invite you to join us for the coming ARTS FIRST.",
            "cn": "我们邀请您加入即将到来的ARTS FIRST。"
          },
          {
            "no": "③",
            "en": "We look forward to welcoming you as we showcase the creativity of the Harvard arts community through performances, art exhibitions and art-making activities.",
            "cn": "我们期待着您的到来，我们将通过表演、艺术展览和艺术创作活动来展示哈佛艺术界的创造力。"
          },
          {
            "no": "④",
            "en": "The festival is a public event for Harvard and community members of all ages.",
            "cn": "该节日是哈佛和社区所有年龄段成员的公共活动。"
          },
          {
            "no": "⑤",
            "en": "Learn about the materials and qualities of watercolor paint with experts from the Harvard Art Museums Materials Lab.",
            "cn": "与哈佛艺术博物馆材料实验室的专家一起了解水彩颜料的材料和质量。"
          },
          {
            "no": "⑥",
            "en": "Try your hand at some of the painting tricks used by artists whose works will be in the upcoming exhibition of American Watercolors 1880-1990: Into the Light.",
            "cn": "尝试一下艺术家们使用的一些绘画技巧，他们的作品将在即将到来的“1880-1990年美国水彩画：进入光”展览中展出。"
          },
          {
            "no": "⑦",
            "en": "From webs to cocoons, invertebrates create some of nature's most delicate and beautiful designs.",
            "cn": "从蛛网到茧，无脊椎动物创造了一些自然界中最精致和美丽的设计。"
          },
          {
            "no": "⑧",
            "en": "Join Javier Marin from the Harvard Museum of Natural History to learn how insects and other invertebrates dance, inspire fashion and create art, while making your own spineless artists out of craft materials.",
            "cn": "和哈佛自然历史博物馆的Javier Marin一起学习昆虫和其他无脊椎动物是如何跳舞、启发时尚和创造艺术的，同时用手工材料制作你自己的无脊椎艺术家。"
          },
          {
            "no": "⑨",
            "en": "Join instructors from the Ceramics Program and great potters from Quincy, Cabot and Mather Houses for demonstrations using the potter's wheel.",
            "cn": "加入陶瓷课程的讲师和来自昆西、卡博特和马瑟住宅的优秀陶工，参加使用陶轮的演示。"
          },
          {
            "no": "⑩",
            "en": "Then create your own masterpiece!",
            "cn": "然后创造你自己的杰作！"
          },
          {
            "no": "⑪",
            "en": "Join the Harvard Undergraduate Knitting Circle to make pom-poms and tassels out of thread, or pick up a pair of needles and learn to knit.",
            "cn": "加入哈佛大学生编织圈，用线制作毛绒球和流苏，或拿起一双针头学习编织。"
          }
        ],
        "fullTranslation": "每个ARTS FIRST节日都是哈佛社区艺术创造力的独特年度庆祝活动。\n我们邀请您加入即将到来的ARTS FIRST。\n我们期待着您的到来，我们将通过表演、艺术展览和艺术创作活动来展示哈佛艺术界的创造力。\n该节日是哈佛和社区所有年龄段成员的公共活动。\n与哈佛艺术博物馆材料实验室的专家一起了解水彩颜料的材料和质量。\n尝试一下艺术家们使用的一些绘画技巧，他们的作品将在即将到来的“1880-1990年美国水彩画：进入光”展览中展出。\n从蛛网到茧，无脊椎动物创造了一些自然界中最精致和美丽的设计。\n和哈佛自然历史博物馆的Javier Marin一起学习昆虫和其他无脊椎动物是如何跳舞、启发时尚和创造艺术的，同时用手工材料制作你自己的无脊椎艺术家。\n加入陶瓷课程的讲师和来自昆西、卡博特和马瑟住宅的优秀陶工，参加使用陶轮的演示。\n然后创造你自己的杰作！\n加入哈佛大学生编织圈，用线制作毛绒球和流苏，或拿起一双针头学习编织。",
        "longSentences": [
          {
            "unitId": "sent_⑧_8",
            "no": "⑧",
            "sentence": "Join Javier Marin from the Harvard Museum of Natural History to learn how insects and other invertebrates dance, inspire fashion and create art, while making your own spineless artists out of craft materials.",
            "trunk": "Join（谓语）+ Javier Marin（宾语）+ to learn...（不定式短语，作Join的宾语补足语）",
            "modifiers": "from the Harvard Museum of Natural History（定语，修饰Javier Marin）",
            "grammarTip": "重点把握长难句主干与从句/非谓语修饰层级关系",
            "translation": "和哈佛自然历史博物馆的Javier Marin一起学习昆虫和其他无脊椎动物是如何跳舞、启发时尚和创造艺术的，同时用手工材料制作你自己的无脊椎艺术家。"
          },
          {
            "unitId": "sent_⑥_6",
            "no": "⑥",
            "sentence": "Try your hand at some of the painting tricks used by artists whose works will be in the upcoming exhibition of American Watercolors 1880-1990: Into the Light.",
            "trunk": "Try（谓语）+ your hand（宾语）+ at some of the painting tricks（宾语补足语）",
            "modifiers": "used by artists...（定语从句，修饰tricks）",
            "grammarTip": "重点把握长难句主干与从句/非谓语修饰层级关系",
            "translation": "尝试一下艺术家们使用的一些绘画技巧，他们的作品将在即将到来的“1880-1990年美国水彩画：进入光”展览中展出。"
          },
          {
            "unitId": "sent_③_3",
            "no": "③",
            "sentence": "We look forward to welcoming you as we showcase the creativity of the Harvard arts community through performances, art exhibitions and art-making activities.",
            "trunk": "We（主语）+ look forward（谓语）+ to welcoming you（宾语）",
            "modifiers": "as we showcase...（状语从句，修饰look forward）",
            "grammarTip": "重点把握长难句主干与从句/非谓语修饰层级关系",
            "translation": "我们期待着您的到来，我们将通过表演、艺术展览和艺术创作活动来展示哈佛艺术界的创造力。"
          },
          {
            "unitId": "sent_⑨_9",
            "no": "⑨",
            "sentence": "Join instructors from the Ceramics Program and great potters from Quincy, Cabot and Mather Houses for demonstrations using the potter's wheel.",
            "trunk": "Join（谓语）+ instructors（宾语）+ for demonstrations（宾语补足语）",
            "modifiers": "from the Ceramics Program and great potters from Quincy, Cabot and Mather Houses（定语，修饰instructors）",
            "grammarTip": "重点把握长难句主干与从句/非谓语修饰层级关系",
            "translation": "加入陶瓷课程的讲师和来自昆西、卡博特和马瑟住宅的优秀陶工，参加使用陶轮的演示。"
          },
          {
            "unitId": "sent_⑪_11",
            "no": "⑪",
            "sentence": "Join the Harvard Undergraduate Knitting Circle to make pom-poms and tassels out of thread, or pick up a pair of needles and learn to knit.",
            "trunk": "Join（谓语）+ the Harvard Undergraduate Knitting Circle（宾语）+ to make...（不定式短语，作Join的宾语补足语）",
            "modifiers": "to make pom-poms and tassels out of thread（不定式短语，作Join的宾语补足语）",
            "grammarTip": "重点把握长难句主干与从句/非谓语修饰层级关系",
            "translation": "加入哈佛大学生编织圈，用线制作毛绒球和流苏，或拿起一双针头学习编织。"
          },
          {
            "unitId": "sent_⑤_5",
            "no": "⑤",
            "sentence": "Learn about the materials and qualities of watercolor paint with experts from the Harvard Art Museums Materials Lab.",
            "trunk": "Learn（谓语）+ about the materials and qualities of watercolor paint（宾语）",
            "modifiers": "with experts from the Harvard Art Museums Materials Lab（介词短语，修饰Learn）",
            "grammarTip": "重点把握长难句主干与从句/非谓语修饰层级关系",
            "translation": "与哈佛艺术博物馆材料实验室的专家一起了解水彩颜料的材料和质量。"
          },
          {
            "unitId": "sent_①_1",
            "no": "①",
            "sentence": "Each ARTS FIRST festival is a unique annual celebration of the Harvard community's artistic creativity.",
            "trunk": "Each ARTS FIRST festival（主语）+ is（谓语）+ a unique annual celebration（表语）",
            "modifiers": "of the Harvard community's artistic creativity（定语，修饰celebration）",
            "grammarTip": "重点把握长难句主干与从句/非谓语修饰层级关系",
            "translation": "每个ARTS FIRST节日都是哈佛社区艺术创造力的独特年度庆祝活动。"
          },
          {
            "unitId": "sent_⑦_7",
            "no": "⑦",
            "sentence": "From webs to cocoons, invertebrates create some of nature's most delicate and beautiful designs.",
            "trunk": "invertebrates（主语）+ create（谓语）+ some of nature's most delicate and beautiful designs（宾语）",
            "modifiers": "From webs to cocoons（介词短语，修饰create）",
            "grammarTip": "重点把握长难句主干与从句/非谓语修饰层级关系",
            "translation": "从蛛网到茧，无脊椎动物创造了一些自然界中最精致和美丽的设计。"
          }
        ]
      },
      "histStudy": null,
      "politicsStudy": null,
      "mathStudy": null,
      "diagramSvg": "",
      "imageUrl": "",
      "sourceFileName": "2024年高考全国甲卷_英语.json",
      "reviewStatus": "approved"
    }
  },
  {
    "page": 8,
    "subjectKey": "en",
    "pageTitle": "英语五维精读 · 高考完形填空语境复现链",
    "badge": "第08面 · 2025高考真题实录",
    "item": {
      "qId": "qb_en25_06_fp_29076",
      "stage": "senior",
      "subjectKey": "en",
      "subjectLabel": "英语",
      "chapterTitle": "第六章 专题",
      "manualNodeId": "senior_en_c36_i6",
      "manualNodeTitle": "题型6：完形填空",
      "difficulty": "中等",
      "questionType": "选择",
      "stem": "阅读下面短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。\nOne August afternoon, I sat in my kitchen staring at a glass vase that hadn’t seen daylight since my wedding.\nMy husband and I had just sold our house and we were busy ___41___ the beloved home our family had spent 23 years filling up. We had decided on key items for the ___42___ we were moving to in town, donated what we could, and rented a place to ___43___ our supposedly important objects. That left a house still ___44___ with things that, while not particularly ___45___, didn’t belong in a landfill (垃圾填埋场).\nI took a picture of the vase and posted it online, for $10. A couple of messages came in, one wanting additional ___46___, another asking for a price cut. As our ___47___ day drew near, I settled on a new price ($0) and reposted it. The ___48___: “I hate this vase. Maybe you won’t.” In an instant, a woman raced into my house and left happily with the vase.\n___49___, I posted more. My daily posts and the ___50___ I received became a precious ray of light in the chaos of my house. Each exchange provided a chance to ___51___ the landfill and to please another person I might not otherwise have ___52___.\nI sit in my apartment today, loving each of the ___53___ that share our small space. I take ___54___ in knowing that, somewhere nearby, someone is ___55___ something that couldn’t come with us.\n\n41. A. painting over  B. looking around  C. emptying out  D. pulling down\n42. A. hotel  B. office  C. cottage  D. apartment\n43. A. store  B. display  C. sell  D. repair\n44. A. covered  B. decorated  C. stuffed  D. equipped\n45. A. conventional  B. valuable  C. complicated  D. tolerable\n46. A. fees  B. photos  C. receipts  D. models\n47. A. move  B. pay  C. market  D. work\n48. A. warning  B. request  C. description  D. reply\n49. A. Confused  B. Interested  C. Disappointed  D. Encouraged\n50. A. visits  B. reports  C. advice  D. money\n51. A. remove  B. spare  C. find  D. check\n52. A. investigated  B. recognized  C. encountered  D. recommended\n53. A. giveaways  B. posts  C. contributions  D. belongings\n54. A. joy  B. part  C. care  D. time\n55. A. anticipating  B. appreciating  C. delivering  D. withdrawing",
      "options": [
        "41. C  42. D  43. A  44. C  45. B",
        "46. B  47. A  48. C  49. D  50. A",
        "51. B  52. C  53. D  54. A  55. B"
      ],
      "answer": "41-45 CDACB  46-50 BACDA  51-55 BCDAB",
      "analysis": "【第一部分：逐题答案与正误全析】\n【逐题答案与选项全析】\n41. 正确答案：C。为什么选这个答案：根据上文“My husband and I had just sold our house”和下文“the beloved home our family had spent 23 years filling up”可推知，此处指作者卖掉了房子，忙着清空房子里的多年来堆积的东西。为什么不选其他选项：A. painting over 粉刷覆盖；B. looking around 环顾四周；D. pulling down 拆除，这些选项的动作与上下文不符。\n\n42. 正确答案：D。为什么选这个答案：根据文章最后一段“I sit in my apartment today”可推知，此处指作者一家人搬到了公寓。为什么不选其他选项：A. hotel 酒店；B. office 办公室；C. cottage 小屋，这些选项与上下文不符。\n\n43. 正确答案：A。为什么选这个答案：根据上文“rented a place”以及下文“our supposedly important objects”可推知，此处指租地方是为了存放重要物品。为什么不选其他选项：B. display 展示；C. sell 出售；D. repair 修理，这些选项的动作与上下文不符。\n\n44. 正确答案：C。为什么选这个答案：根据上文“rented a place to store our supposedly important objects”以及下文“with things”可推知，此处指房子里仍塞满物品。为什么不选其他选项：A. covered 覆盖的；B. decorated 装饰的；D. equipped 配备的，这些选项的描述与上下文不符。\n\n45. 正确答案：B。为什么选这个答案：根据上文“while not particularly”以及下文“didn’t belong in a landfill”可推知，此处指虽不贵重但不应丢弃的物品。为什么不选其他选项：A. conventional 传统的；C. complicated 复杂的；D. tolerable 可容忍的，这些选项的描述与上下文不符。\n\n46. 正确答案：B。为什么选这个答案：根据上文“I took a picture of the vase”及“additional”可推知，此处指有人索要更多照片。为什么不选其他选项：A. fees 费用；C. receipts 收据；D. models 模型，这些选项的描述与上下文不符。\n\n47. 正确答案：A。为什么选这个答案：根据前文搬家背景及下文“day drew near”可推知，此处指搬家日临近。为什么不选其他选项：B. pay 支付；C. market 市场；D. work 工作，这些选项的描述与上下文不符。\n\n48. 正确答案：C。为什么选这个答案：根据上文“I took a picture of the vase and posted it online”以及下文“I hate this vase. Maybe you won’t.”可推知，此处指是重新发布的对花瓶的描述。为什么不选其他选项：A. warning 警告；B. request 请求；D. reply 回复，这些选项的描述与上下文不符。\n\n49. 正确答案：D。为什么选这个答案：根据上文“In an instant, a woman raced into my house and left happily with the vase.”以及作者后文持续发帖的行为，可推知，此处指作者受到鼓舞。为什么不选其他选项：A. Confused 困惑的；B. Interested 感兴趣的；C. Disappointed 失望的，这些选项的描述与上下文不符。\n\n50. 正确答案：A。为什么选这个答案：根据上文“In an instant, a woman raced into my house”以及“My daily posts”和后文的互动，可推知，此处指去作者家里拜访。为什么不选其他选项：B. reports 报告；C. advice 建议；D. money 钱，这些选项的描述与上下文不符。\n\n51. 正确答案：B。为什么选这个答案：根据上文语境以及下文“the landfill”可推知，此处指作者用免费赠送旧物来代替丢掉旧物垃圾填埋，此处spare引申为“免去”表示免得去垃圾填埋场丢东西。为什么不选其他选项：A. remove 移除；C. find 发现；D. check 检查，这些选项的描述与上下文不符。\n\n52. 正确答案：C。为什么选这个答案：根据上文“another person I might not otherwise”可推知，此处指免费赠送旧物让原本不会遇见的人感到高兴。为什么不选其他选项：A. investigated 调查；B. recognized 认出；D. recommended 推荐，这些选项的描述与上下文不符。\n\n53. 正确答案：D。为什么选这个答案：结合语境，再根据上文“I sit in my apartment today”以及下文“share our small space”可推知，此处指现在拥有的物品。为什么不选其他选项：A. giveaways 赠品；B. posts 帖子；C. contributions 贡献，这些选项的描述与上下文不符。\n\n54. 正确答案：A。为什么选这个答案：结合语境，再根据上文“loving each of the belongings that share our small space.”以及下文“in knowing that, somewhere nearby”可推知，此处指作者免费赠送旧物，也从中获得了快乐。为什么不选其他选项：B. part 部分；C. care 关心；D. time 时间，这些选项的描述与上下文不符。\n\n55. 正确答案：B。为什么选这个答案：根据上文“I take joy in knowing that, somewhere nearby”以及下文“something that couldn’t come with us”可推知，此处指他人在欣赏这些作者带不走的，赠予的物品。为什么不选其他选项：A. anticipating 期待；C. delivering 递送；D. withdrawing 撤回，这些选项的描述与上下文不符。\n\n【第二部分：语篇深度精读拓展】\n【全篇逐句对照翻译】\n① One August afternoon, I sat in my kitchen staring at a glass vase that hadn’t seen daylight since my wedding.\n中文：八月的一个下午，我坐在厨房里，盯着一个自从我结婚以来就没见过阳光的玻璃花瓶。\n\n② My husband and I had just sold our house and we were busy emptying out the beloved home our family had spent 23 years filling up.\n中文：我和丈夫刚刚卖掉了我们的房子，我们正忙着清空我们一家人花了23年时间填满的房子。\n\n③ We had decided on key items for the apartment we were moving to in town, donated what we could, and rented a place to store our supposedly important objects.\n中文：我们已经为即将搬到城里的公寓选定了关键物品，尽可能捐赠了能捐的东西，并租了一个地方来存放我们自认为重要的物品。\n\n④ That left a house still stuffed with things that, while not particularly valuable, didn’t belong in a landfill.\n中文：这使得房子里仍然塞满了那些虽然不是特别值钱，但不应该放在垃圾填埋场的东西。\n\n⑤ I took a picture of the vase and posted it online, for $10.\n中文：我拍了一张花瓶的照片，并以10美元的价格在线发布。\n\n⑥ A couple of messages came in, one wanting additional photos, another asking for a price cut.\n中文：有几条信息进来了，一条想要更多的照片，另一条请求降价。\n\n⑦ As our move day drew near, I settled on a new price ($0) and reposted it.\n中文：随着搬家日的临近，我确定了一个新的价格（0美元）并重新发布了它。\n\n⑧ The description: “I hate this vase. Maybe you won’t.”\n中文：描述：“我讨厌这个花瓶。也许你不会。”\n\n⑨ In an instant, a woman raced into my house and left happily with the vase.\n中文：瞬间，一位女性冲进我的房子，高兴地带着花瓶离开了。\n\n⑩ Encouraged, I posted more.\n中文：受到鼓励，我发布了更多。\n\n⑪ My daily posts and the visits I received became a precious ray of light in the chaos of my house.\n中文：我每天收到的帖子和来我家里的拜访，在我混乱的房子里变成了一束珍贵的光芒。\n\n⑫ Each exchange provided a chance to spare the landfill and to please another person I might not otherwise have encountered.\n中文：每一次交换都提供了一个避免垃圾填埋的机会，也让我得以取悦另一个原本可能不会遇到的人。\n\n⑬ I sit in my apartment today, loving each of the belongings that share our small space.\n中文：今天我坐在我的公寓里，爱着我们小空间里的每一件所有物。\n\n⑭ I take joy in knowing that, somewhere nearby, someone is appreciating something that couldn’t come with us.\n中文：知道就在附近的某个地方，有人正在欣赏着这件无法随我们一起走的东西，我感到很快乐。\n\n【逐句语法结构详细剖析】\n① One August afternoon, I sat in my kitchen staring at a glass vase that hadn’t seen daylight since my wedding.\n- 句子主干：I sat in my kitchen staring at a glass vase\n- 修饰成分：One August afternoon（时间状语），that hadn’t seen daylight since my wedding（定语从句，修饰glass vase）\n\n② My husband and I had just sold our house and we were busy emptying out the beloved home our family had spent 23 years filling up.\n- 句子主干：My husband and I had just sold our house and we were busy emptying out the beloved home\n- 修饰成分：our family had spent 23 years filling up（定语从句，修饰the beloved home）\n\n③ We had decided on key items for the apartment we were moving to in town, donated what we could, and rented a place to store our supposedly important objects.\n- 句子主干：We had decided on key items for the apartment，donated what we could，and rented a place to store our supposedly important objects\n- 修饰成分：we were moving to in town（定语从句，修饰the apartment），our supposedly important objects（定语，修饰objects）\n\n④ That left a house still stuffed with things that, while not particularly valuable, didn’t belong in a landfill.\n- 句子主干：That left a house still stuffed with things\n- 修饰成分：while not particularly valuable（让步状语），didn’t belong in a landfill（定语从句，修饰things）\n\n⑤ I took a picture of the vase and posted it online, for $10.\n- 句子主干：I took a picture of the vase and posted it online\n- 修饰成分：for $10（方式状语）\n\n⑥ A couple of messages came in, one wanting additional photos, another asking for a price cut.\n- 句子主干：A couple of messages came in\n- 修饰成分：one wanting additional photos（定语从句，修饰messages），another asking for a price cut（定语从句，修饰messages）\n\n⑦ As our move day drew near, I settled on a new price ($0) and reposted it.\n- 句子主干：I settled on a new price ($0) and reposted it\n- 修饰成分：As our move day drew near（时间状语）\n\n⑧ The description: “I hate this vase. Maybe you won’t.”\n- 句子主干：The description\n- 修饰成分：“I hate this vase. Maybe you won’t.”（同位语）\n\n⑨ In an instant, a woman raced into my house and left happily with the vase.\n- 句子主干：a woman raced into my house and left happily with the vase\n- 修饰成分：In an instant（时间状语）\n\n⑩ Encouraged, I posted more.\n- 句子主干：I posted more\n- 修饰成分：Encouraged（状语）\n\n⑪ My daily posts and the visits I received became a precious ray of light in the chaos of my house.\n- 句子主干：My daily posts and the visits I received became a precious ray of light\n- 修饰成分：in the chaos of my house（地点状语）\n\n⑫ Each exchange provided a chance to spare the landfill and to please another person I might not otherwise have encountered.\n- 句子主干：Each exchange provided a chance to spare the landfill and to please another person\n- 修饰成分：I might not otherwise have encountered（定语从句，修饰another person）\n\n⑬ I sit in my apartment today, loving each of the belongings that share our small space.\n- 句子主干：I sit in my apartment today, loving each of the belongings\n- 修饰成分：that share our small space（定语从句，修饰belongings）\n\n⑭ I take joy in knowing that, somewhere nearby, someone is appreciating something that couldn’t come with us.\n- 句子主干：I take joy in knowing that someone is appreciating something\n- 修饰成分：somewhere nearby（地点状语），that couldn’t come with us（定语从句，修饰something）\n\n【超初中词汇列表精讲】\n| 单词 | 音标 | 词性 | 本篇中文释义 | 延伸扩展 |\n| --- | --- | --- | --- | --- |\n| vase | /veɪz/ | 名词 | 花瓶 | 同根词：vases（复数）；近义词：jar，urn；固定搭配：vase of flowers（花瓶里的鲜花） |\n| donated | /doʊˈneɪtɪd/ | 动词 | 捐赠 | 同根词：donation（捐赠）；近义词：give，contribute；固定搭配：donate to charity（捐赠给慈善机构） |\n| rented | /ˈrɛntɪd/ | 动词 | 租借 | 同根词：rental（租借）；近义词：lease，hire；固定搭配：rent a car（租车） |\n| supposedly | /səˈpoʊzɪdli/ | 副词 | 据说，所谓 | 同根词：suppose（假设）；近义词：allegedly，reportedly；固定搭配：supposedly true（据说是真的） |\n| landfill | /ˈlændfɪl/ | 名词 | 垃圾填埋场 | 同根词：landfilling（垃圾填埋）；近义词：dump，waste disposal；固定搭配：landfill site（垃圾填埋场） |\n| precious | /ˈprɛʃəs/ | 形容词 | 宝贵的 | 同根词：preciousness（宝贵）；近义词：valuable，priceless；固定搭配：precious time（宝贵的时间） |\n| chaos | /ˈkeɪɒs/ | 名词 | 混乱 | 同根词：chaotic（混乱的）；近义词：confusion，disorder；固定搭配：chaos theory（混沌理论） |\n| encouraged | /ɪnˈkʌrɪdʒd/ | 动词 | 鼓励 | 同根词：encouragement（鼓励）；近义词：motivate，inspire；固定搭配：encourage someone to do something（鼓励某人做某事） |\n| spare | /spɛr/ | 动词 | 省得，免去 | 同根词：sparing（省得）；近义词：save，avoid；固定搭配：spare time（空闲时间） |\n| encountered | /ɪnˈkaʊntərd/ | 动词 | 遇见 | 同根词：encounter（遇见）；近义词：meet，come across；固定搭配：encounter a problem（遇到问题） |\n| belonging | /bɪˈlɒŋɪŋ/ | 名词 | 所有物 | 同根词：belong（属于）；近义词：possession，property；固定搭配：belong to someone（属于某人） |\n| appreciating | /əˈprɛʃieɪtɪŋ/ | 动词 | 欣赏 | 同根词：appreciation（欣赏）；近义词：admire，value；固定搭配：appreciate someone's help（感谢某人的帮助） |\n\n【本篇重点语法点专题精讲】\n1. 非谓语动词作定语：在句子\"My husband and I had just sold our house and we were busy emptying out the beloved home our family had spent 23 years filling up.\"中，\"emptying out\"是非谓语动词作定语，修饰\"the beloved home\"。\n2. 关系代词：在句子\"Each exchange provided a chance to spare the landfill and to please another person I might not otherwise have encountered.\"中，\"which\"被省略，使用关系代词\"that\"来引导定语从句。\n3. 虚拟语气：在句子\"I hate this vase. Maybe you won’t.\"中，使用虚拟语气\"won’t\"来表示与事实相反的假设。\n4. 时态语态呼应：在句子\"I sit in my apartment today, loving each of the belongings that share our small space.\"中，使用现在时态\"sit\"和\"loving\"来表示当前的状态和情感。\n\n【高考实战解题策略】\n1. 仔细阅读题目和选项，确定题目要求和选项的含义。\n2. 根据题目和选项的含义，确定需要使用的语法和词汇。\n3. 使用排除法和同义词替换法来确定正确的选项。\n4. 检查每个选项的语法和词汇是否正确，确定最合适的选项。",
      "enStudy": {
        "translation": "① One August afternoon, I sat in my kitchen staring at a glass vase that hadn’t seen daylight since my wedding.\n中文：八月的一个下午，我坐在厨房里，盯着一个自从我结婚以来就没见过阳光的玻璃花瓶。\n\n② My husband and I had just sold our house and we were busy emptying out the beloved home our family had spent 23 years filling up.\n中文：我和丈夫刚刚卖掉了我们的房子，我们正忙着清空我们一家人花了23年时间填满的房子。\n\n③ We had decided on key items for the apartment we were moving to in town, donated what we could, and rented a place to store our supposedly important objects.\n中文：我们已经为即将搬到城里的公寓选定了关键物品，尽可能捐赠了能捐的东西，并租了一个地方来存放我们自认为重要的物品。\n\n④ That left a house still stuffed with things that, while not particularly valuable, didn’t belong in a landfill.\n中文：这使得房子里仍然塞满了那些虽然不是特别值钱，但不应该放在垃圾填埋场的东西。\n\n⑤ I took a picture of the vase and posted it online, for $10.\n中文：我拍了一张花瓶的照片，并以10美元的价格在线发布。\n\n⑥ A couple of messages came in, one wanting additional photos, another asking for a price cut.\n中文：有几条信息进来了，一条想要更多的照片，另一条请求降价。\n\n⑦ As our move day drew near, I settled on a new price ($0) and reposted it.\n中文：随着搬家日的临近，我确定了一个新的价格（0美元）并重新发布了它。\n\n⑧ The description: “I hate this vase. Maybe you won’t.”\n中文：描述：“我讨厌这个花瓶。也许你不会。”\n\n⑨ In an instant, a woman raced into my house and left happily with the vase.\n中文：瞬间，一位女性冲进我的房子，高兴地带着花瓶离开了。\n\n⑩ Encouraged, I posted more.\n中文：受到鼓励，我发布了更多。\n\n⑪ My daily posts and the visits I received became a precious ray of light in the chaos of my house.\n中文：我每天收到的帖子和来我家里的拜访，在我混乱的房子里变成了一束珍贵的光芒。\n\n⑫ Each exchange provided a chance to spare the landfill and to please another person I might not otherwise have encountered.\n中文：每一次交换都提供了一个避免垃圾填埋的机会，也让我得以取悦另一个原本可能不会遇到的人。\n\n⑬ I sit in my apartment today, loving each of the belongings that share our small space.\n中文：今天我坐在我的公寓里，爱着我们小空间里的每一件所有物。\n\n⑭ I take joy in knowing that, somewhere nearby, someone is appreciating something that couldn’t come with us.\n中文：知道就在附近的某个地方，有人正在欣赏着这件无法随我们一起走的东西，我感到很快乐。",
        "deepAnalysis": "【第一部分：逐题答案与正误全析】\n【逐题答案与选项全析】\n41. 正确答案：C。为什么选这个答案：根据上文“My husband and I had just sold our house”和下文“the beloved home our family had spent 23 years filling up”可推知，此处指作者卖掉了房子，忙着清空房子里的多年来堆积的东西。为什么不选其他选项：A. painting over 粉刷覆盖；B. looking around 环顾四周；D. pulling down 拆除，这些选项的动作与上下文不符。\n\n42. 正确答案：D。为什么选这个答案：根据文章最后一段“I sit in my apartment today”可推知，此处指作者一家人搬到了公寓。为什么不选其他选项：A. hotel 酒店；B. office 办公室；C. cottage 小屋，这些选项与上下文不符。\n\n43. 正确答案：A。为什么选这个答案：根据上文“rented a place”以及下文“our supposedly important objects”可推知，此处指租地方是为了存放重要物品。为什么不选其他选项：B. display 展示；C. sell 出售；D. repair 修理，这些选项的动作与上下文不符。\n\n44. 正确答案：C。为什么选这个答案：根据上文“rented a place to store our supposedly important objects”以及下文“with things”可推知，此处指房子里仍塞满物品。为什么不选其他选项：A. covered 覆盖的；B. decorated 装饰的；D. equipped 配备的，这些选项的描述与上下文不符。\n\n45. 正确答案：B。为什么选这个答案：根据上文“while not particularly”以及下文“didn’t belong in a landfill”可推知，此处指虽不贵重但不应丢弃的物品。为什么不选其他选项：A. conventional 传统的；C. complicated 复杂的；D. tolerable 可容忍的，这些选项的描述与上下文不符。\n\n46. 正确答案：B。为什么选这个答案：根据上文“I took a picture of the vase”及“additional”可推知，此处指有人索要更多照片。为什么不选其他选项：A. fees 费用；C. receipts 收据；D. models 模型，这些选项的描述与上下文不符。\n\n47. 正确答案：A。为什么选这个答案：根据前文搬家背景及下文“day drew near”可推知，此处指搬家日临近。为什么不选其他选项：B. pay 支付；C. market 市场；D. work 工作，这些选项的描述与上下文不符。\n\n48. 正确答案：C。为什么选这个答案：根据上文“I took a picture of the vase and posted it online”以及下文“I hate this vase. Maybe you won’t.”可推知，此处指是重新发布的对花瓶的描述。为什么不选其他选项：A. warning 警告；B. request 请求；D. reply 回复，这些选项的描述与上下文不符。\n\n49. 正确答案：D。为什么选这个答案：根据上文“In an instant, a woman raced into my house and left happily with the vase.”以及作者后文持续发帖的行为，可推知，此处指作者受到鼓舞。为什么不选其他选项：A. Confused 困惑的；B. Interested 感兴趣的；C. Disappointed 失望的，这些选项的描述与上下文不符。\n\n50. 正确答案：A。为什么选这个答案：根据上文“In an instant, a woman raced into my house”以及“My daily posts”和后文的互动，可推知，此处指去作者家里拜访。为什么不选其他选项：B. reports 报告；C. advice 建议；D. money 钱，这些选项的描述与上下文不符。\n\n51. 正确答案：B。为什么选这个答案：根据上文语境以及下文“the landfill”可推知，此处指作者用免费赠送旧物来代替丢掉旧物垃圾填埋，此处spare引申为“免去”表示免得去垃圾填埋场丢东西。为什么不选其他选项：A. remove 移除；C. find 发现；D. check 检查，这些选项的描述与上下文不符。\n\n52. 正确答案：C。为什么选这个答案：根据上文“another person I might not otherwise”可推知，此处指免费赠送旧物让原本不会遇见的人感到高兴。为什么不选其他选项：A. investigated 调查；B. recognized 认出；D. recommended 推荐，这些选项的描述与上下文不符。\n\n53. 正确答案：D。为什么选这个答案：结合语境，再根据上文“I sit in my apartment today”以及下文“share our small space”可推知，此处指现在拥有的物品。为什么不选其他选项：A. giveaways 赠品；B. posts 帖子；C. contributions 贡献，这些选项的描述与上下文不符。\n\n54. 正确答案：A。为什么选这个答案：结合语境，再根据上文“loving each of the belongings that share our small space.”以及下文“in knowing that, somewhere nearby”可推知，此处指作者免费赠送旧物，也从中获得了快乐。为什么不选其他选项：B. part 部分；C. care 关心；D. time 时间，这些选项的描述与上下文不符。\n\n55. 正确答案：B。为什么选这个答案：根据上文“I take joy in knowing that, somewhere nearby”以及下文“something that couldn’t come with us”可推知，此处指他人在欣赏这些作者带不走的，赠予的物品。为什么不选其他选项：A. anticipating 期待；C. delivering 递送；D. withdrawing 撤回，这些选项的描述与上下文不符。\n\n【第二部分：语篇深度精读拓展】\n【全篇逐句对照翻译】\n① One August afternoon, I sat in my kitchen staring at a glass vase that hadn’t seen daylight since my wedding.\n中文：八月的一个下午，我坐在厨房里，盯着一个自从我结婚以来就没见过阳光的玻璃花瓶。\n\n② My husband and I had just sold our house and we were busy emptying out the beloved home our family had spent 23 years filling up.\n中文：我和丈夫刚刚卖掉了我们的房子，我们正忙着清空我们一家人花了23年时间填满的房子。\n\n③ We had decided on key items for the apartment we were moving to in town, donated what we could, and rented a place to store our supposedly important objects.\n中文：我们已经为即将搬到城里的公寓选定了关键物品，尽可能捐赠了能捐的东西，并租了一个地方来存放我们自认为重要的物品。\n\n④ That left a house still stuffed with things that, while not particularly valuable, didn’t belong in a landfill.\n中文：这使得房子里仍然塞满了那些虽然不是特别值钱，但不应该放在垃圾填埋场的东西。\n\n⑤ I took a picture of the vase and posted it online, for $10.\n中文：我拍了一张花瓶的照片，并以10美元的价格在线发布。\n\n⑥ A couple of messages came in, one wanting additional photos, another asking for a price cut.\n中文：有几条信息进来了，一条想要更多的照片，另一条请求降价。\n\n⑦ As our move day drew near, I settled on a new price ($0) and reposted it.\n中文：随着搬家日的临近，我确定了一个新的价格（0美元）并重新发布了它。\n\n⑧ The description: “I hate this vase. Maybe you won’t.”\n中文：描述：“我讨厌这个花瓶。也许你不会。”\n\n⑨ In an instant, a woman raced into my house and left happily with the vase.\n中文：瞬间，一位女性冲进我的房子，高兴地带着花瓶离开了。\n\n⑩ Encouraged, I posted more.\n中文：受到鼓励，我发布了更多。\n\n⑪ My daily posts and the visits I received became a precious ray of light in the chaos of my house.\n中文：我每天收到的帖子和来我家里的拜访，在我混乱的房子里变成了一束珍贵的光芒。\n\n⑫ Each exchange provided a chance to spare the landfill and to please another person I might not otherwise have encountered.\n中文：每一次交换都提供了一个避免垃圾填埋的机会，也让我得以取悦另一个原本可能不会遇到的人。\n\n⑬ I sit in my apartment today, loving each of the belongings that share our small space.\n中文：今天我坐在我的公寓里，爱着我们小空间里的每一件所有物。\n\n⑭ I take joy in knowing that, somewhere nearby, someone is appreciating something that couldn’t come with us.\n中文：知道就在附近的某个地方，有人正在欣赏着这件无法随我们一起走的东西，我感到很快乐。\n\n【逐句语法结构详细剖析】\n① One August afternoon, I sat in my kitchen staring at a glass vase that hadn’t seen daylight since my wedding.\n- 句子主干：I sat in my kitchen staring at a glass vase\n- 修饰成分：One August afternoon（时间状语），that hadn’t seen daylight since my wedding（定语从句，修饰glass vase）\n\n② My husband and I had just sold our house and we were busy emptying out the beloved home our family had spent 23 years filling up.\n- 句子主干：My husband and I had just sold our house and we were busy emptying out the beloved home\n- 修饰成分：our family had spent 23 years filling up（定语从句，修饰the beloved home）\n\n③ We had decided on key items for the apartment we were moving to in town, donated what we could, and rented a place to store our supposedly important objects.\n- 句子主干：We had decided on key items for the apartment，donated what we could，and rented a place to store our supposedly important objects\n- 修饰成分：we were moving to in town（定语从句，修饰the apartment），our supposedly important objects（定语，修饰objects）\n\n④ That left a house still stuffed with things that, while not particularly valuable, didn’t belong in a landfill.\n- 句子主干：That left a house still stuffed with things\n- 修饰成分：while not particularly valuable（让步状语），didn’t belong in a landfill（定语从句，修饰things）\n\n⑤ I took a picture of the vase and posted it online, for $10.\n- 句子主干：I took a picture of the vase and posted it online\n- 修饰成分：for $10（方式状语）\n\n⑥ A couple of messages came in, one wanting additional photos, another asking for a price cut.\n- 句子主干：A couple of messages came in\n- 修饰成分：one wanting additional photos（定语从句，修饰messages），another asking for a price cut（定语从句，修饰messages）\n\n⑦ As our move day drew near, I settled on a new price ($0) and reposted it.\n- 句子主干：I settled on a new price ($0) and reposted it\n- 修饰成分：As our move day drew near（时间状语）\n\n⑧ The description: “I hate this vase. Maybe you won’t.”\n- 句子主干：The description\n- 修饰成分：“I hate this vase. Maybe you won’t.”（同位语）\n\n⑨ In an instant, a woman raced into my house and left happily with the vase.\n- 句子主干：a woman raced into my house and left happily with the vase\n- 修饰成分：In an instant（时间状语）\n\n⑩ Encouraged, I posted more.\n- 句子主干：I posted more\n- 修饰成分：Encouraged（状语）\n\n⑪ My daily posts and the visits I received became a precious ray of light in the chaos of my house.\n- 句子主干：My daily posts and the visits I received became a precious ray of light\n- 修饰成分：in the chaos of my house（地点状语）\n\n⑫ Each exchange provided a chance to spare the landfill and to please another person I might not otherwise have encountered.\n- 句子主干：Each exchange provided a chance to spare the landfill and to please another person\n- 修饰成分：I might not otherwise have encountered（定语从句，修饰another person）\n\n⑬ I sit in my apartment today, loving each of the belongings that share our small space.\n- 句子主干：I sit in my apartment today, loving each of the belongings\n- 修饰成分：that share our small space（定语从句，修饰belongings）\n\n⑭ I take joy in knowing that, somewhere nearby, someone is appreciating something that couldn’t come with us.\n- 句子主干：I take joy in knowing that someone is appreciating something\n- 修饰成分：somewhere nearby（地点状语），that couldn’t come with us（定语从句，修饰something）\n\n【超初中词汇列表精讲】\n| 单词 | 音标 | 词性 | 本篇中文释义 | 延伸扩展 |\n| --- | --- | --- | --- | --- |\n| vase | /veɪz/ | 名词 | 花瓶 | 同根词：vases（复数）；近义词：jar，urn；固定搭配：vase of flowers（花瓶里的鲜花） |\n| donated | /doʊˈneɪtɪd/ | 动词 | 捐赠 | 同根词：donation（捐赠）；近义词：give，contribute；固定搭配：donate to charity（捐赠给慈善机构） |\n| rented | /ˈrɛntɪd/ | 动词 | 租借 | 同根词：rental（租借）；近义词：lease，hire；固定搭配：rent a car（租车） |\n| supposedly | /səˈpoʊzɪdli/ | 副词 | 据说，所谓 | 同根词：suppose（假设）；近义词：allegedly，reportedly；固定搭配：supposedly true（据说是真的） |\n| landfill | /ˈlændfɪl/ | 名词 | 垃圾填埋场 | 同根词：landfilling（垃圾填埋）；近义词：dump，waste disposal；固定搭配：landfill site（垃圾填埋场） |\n| precious | /ˈprɛʃəs/ | 形容词 | 宝贵的 | 同根词：preciousness（宝贵）；近义词：valuable，priceless；固定搭配：precious time（宝贵的时间） |\n| chaos | /ˈkeɪɒs/ | 名词 | 混乱 | 同根词：chaotic（混乱的）；近义词：confusion，disorder；固定搭配：chaos theory（混沌理论） |\n| encouraged | /ɪnˈkʌrɪdʒd/ | 动词 | 鼓励 | 同根词：encouragement（鼓励）；近义词：motivate，inspire；固定搭配：encourage someone to do something（鼓励某人做某事） |\n| spare | /spɛr/ | 动词 | 省得，免去 | 同根词：sparing（省得）；近义词：save，avoid；固定搭配：spare time（空闲时间） |\n| encountered | /ɪnˈkaʊntərd/ | 动词 | 遇见 | 同根词：encounter（遇见）；近义词：meet，come across；固定搭配：encounter a problem（遇到问题） |\n| belonging | /bɪˈlɒŋɪŋ/ | 名词 | 所有物 | 同根词：belong（属于）；近义词：possession，property；固定搭配：belong to someone（属于某人） |\n| appreciating | /əˈprɛʃieɪtɪŋ/ | 动词 | 欣赏 | 同根词：appreciation（欣赏）；近义词：admire，value；固定搭配：appreciate someone's help（感谢某人的帮助） |\n\n【本篇重点语法点专题精讲】\n1. 非谓语动词作定语：在句子\"My husband and I had just sold our house and we were busy emptying out the beloved home our family had spent 23 years filling up.\"中，\"emptying out\"是非谓语动词作定语，修饰\"the beloved home\"。\n2. 关系代词：在句子\"Each exchange provided a chance to spare the landfill and to please another person I might not otherwise have encountered.\"中，\"which\"被省略，使用关系代词\"that\"来引导定语从句。\n3. 虚拟语气：在句子\"I hate this vase. Maybe you won’t.\"中，使用虚拟语气\"won’t\"来表示与事实相反的假设。\n4. 时态语态呼应：在句子\"I sit in my apartment today, loving each of the belongings that share our small space.\"中，使用现在时态\"sit\"和\"loving\"来表示当前的状态和情感。\n\n【高考实战解题策略】\n1. 仔细阅读题目和选项，确定题目要求和选项的含义。\n2. 根据题目和选项的含义，确定需要使用的语法和词汇。\n3. 使用排除法和同义词替换法来确定正确的选项。\n4. 检查每个选项的语法和词汇是否正确，确定最合适的选项。",
        "vocabHandout": [
          {
            "word": "emptying",
            "phoneticPosMeaning": "/ˈemptiɪŋ/ v. 清空",
            "wordFamily": "empty, emptier, emptiest",
            "synonyms": "clearing, clearing out, clearing away",
            "confusable": "emptying out - clearing out",
            "etymology": "后缀 -ing（动名词/现在分词后缀）辅助拆词记忆",
            "polysemy": "注意在高考语篇中结合上下文搭配体会该词的语境引申义与情感色彩"
          },
          {
            "word": "valuable",
            "phoneticPosMeaning": "/ˈvæljuəbəl/ adj. 有价值的",
            "wordFamily": "value, valuable, valuables",
            "synonyms": "precious, priceless, costly",
            "confusable": "valuable - invaluable",
            "etymology": "val-（强壮、有价值）+ -able → 有价值的、贵重的",
            "polysemy": "易错陷阱：invaluable 并非“无价值的”，而是“无价的、极其宝贵的”！（valueless 才是无价值的）"
          },
          {
            "word": "description",
            "phoneticPosMeaning": "/dɪˈskrɪpʃən/ n. 描述",
            "wordFamily": "describe, description, descriptive",
            "synonyms": "depiction, portrayal, explanation",
            "confusable": "description - prescription",
            "etymology": "前缀 de-（表“去除/向下”） + 后缀 -tion/-sion（抽象名词后缀）辅助拆词记忆",
            "polysemy": "注意在高考语篇中结合上下文搭配体会该词的语境引申义与情感色彩"
          },
          {
            "word": "encouraged",
            "phoneticPosMeaning": "/ɪnˈkʌrɪdʒd/ adj. 受鼓励的",
            "wordFamily": "encourage, encouragement, encouraging",
            "synonyms": "inspired, motivated, spurred",
            "confusable": "encouraged - discouraged",
            "etymology": "前缀 en-（表“使……进入状态”） + 后缀 -ed（过去分词/形容词化修饰语）辅助拆词记忆",
            "polysemy": "注意在高考语篇中结合上下文搭配体会该词的语境引申义与情感色彩"
          },
          {
            "word": "spare",
            "phoneticPosMeaning": "/speər/ v. 免得, 节省",
            "wordFamily": "spare, sparer, sparsest",
            "synonyms": "save, conserve, preserve",
            "confusable": "spare - spare time",
            "etymology": "源自古英语 sparian（节制、宽免）",
            "polysemy": "高考完形多义高频词：adj. 备用的/空闲的；v. 抽出（时间）、饶恕、省去、免除"
          },
          {
            "word": "appreciating",
            "phoneticPosMeaning": "/əˈpriːʃiˌeɪtɪŋ/ v. 欣赏",
            "wordFamily": "appreciate, appreciation, appreciative",
            "synonyms": "valuing, prizing, treasuring",
            "confusable": "appreciating - depreciating",
            "etymology": "后缀 -ing（动名词/现在分词后缀）辅助拆词记忆",
            "polysemy": "注意在高考语篇中结合上下文搭配体会该词的语境引申义与情感色彩"
          },
          {
            "word": "belongings",
            "phoneticPosMeaning": "/bəˈlɔŋɪŋz/ n. 所有物",
            "wordFamily": "belong, belonging, belongings",
            "synonyms": "possessions, property, goods",
            "confusable": "belongings - longings",
            "etymology": "核心词根词块 “belongings”：建议结合语境例句与同根派生家族整体记忆",
            "polysemy": "注意在高考语篇中结合上下文搭配体会该词的语境引申义与情感色彩"
          },
          {
            "word": "joy",
            "phoneticPosMeaning": "/dʒɔɪ/ n. 快乐",
            "wordFamily": "joy, joyful, joyfully",
            "synonyms": "happiness, delight, pleasure",
            "confusable": "joy - enjoy",
            "etymology": "核心词根词块 “joy”：建议结合语境例句与同根派生家族整体记忆",
            "polysemy": "注意在高考语篇中结合上下文搭配体会该词的语境引申义与情感色彩"
          },
          {
            "word": "landfill",
            "phoneticPosMeaning": "/ˈlændfɪl/ n. 垃圾填埋场",
            "wordFamily": "land, fill, landfill",
            "synonyms": "dump, waste disposal, garbage dump",
            "confusable": "landfill - landfill site",
            "etymology": "核心词根词块 “landfill”：建议结合语境例句与同根派生家族整体记忆",
            "polysemy": "注意在高考语篇中结合上下文搭配体会该词的语境引申义与情感色彩"
          }
        ],
        "meta": {
          "year": "2025",
          "paperType": "新课标Ⅰ卷 / 全国Ⅰ卷",
          "paperTitle": "2025年普通高等学校招生全国统一考试（全国Ⅰ卷·英语）",
          "category": "完形填空",
          "genre": "生活感悟记叙文"
        },
        "questionAnalyses": [
          {
            "unitId": "q_41",
            "no": "41",
            "answer": "C",
            "locate": "根据上文“My husband and I had just sold our house”和下文“the beloved home our family had spent 23 years filling up”可推知，此处指作者卖掉了房子，忙着清空房子里的多年来堆积的东西",
            "analysis": "根据上文“My husband and I had just sold our house”和下文“the beloved home our family had spent 23 years filling up”可推知，此处指作者卖掉了房子，忙着清空房子里的多年来堆积的东西",
            "distractors": "A. painting over 粉刷覆盖；B. looking around 环顾四周；D. pulling down 拆除，这些选项的动作与上下文不符",
            "strategy": "1. 仔细阅读题目和选项，确定题目要求和选项的含义。；2. 根据题目和选项的含义，确定需要使用的语法和词汇。"
          },
          {
            "unitId": "q_42",
            "no": "42",
            "answer": "D",
            "locate": "见原文对应段落语境线索",
            "analysis": "根据文章最后一段“I sit in my apartment today”可推知，此处指作者一家人搬到了公寓",
            "distractors": "A. hotel 酒店；B. office 办公室；C. cottage 小屋，这些选项与上下文不符",
            "strategy": "1. 仔细阅读题目和选项，确定题目要求和选项的含义。；2. 根据题目和选项的含义，确定需要使用的语法和词汇。"
          },
          {
            "unitId": "q_43",
            "no": "43",
            "answer": "A",
            "locate": "根据上文“rented a place”以及下文“our supposedly important objects”可推知，此处指租地方是为了存放重要物品",
            "analysis": "根据上文“rented a place”以及下文“our supposedly important objects”可推知，此处指租地方是为了存放重要物品",
            "distractors": "B. display 展示；C. sell 出售；D. repair 修理，这些选项的动作与上下文不符",
            "strategy": "1. 仔细阅读题目和选项，确定题目要求和选项的含义。；2. 根据题目和选项的含义，确定需要使用的语法和词汇。"
          },
          {
            "unitId": "q_44",
            "no": "44",
            "answer": "C",
            "locate": "根据上文“rented a place to store our supposedly important objects”以及下文“with things”可推知，此处指房子里仍塞满物品",
            "analysis": "根据上文“rented a place to store our supposedly important objects”以及下文“with things”可推知，此处指房子里仍塞满物品",
            "distractors": "A. covered 覆盖的；B. decorated 装饰的；D. equipped 配备的，这些选项的描述与上下文不符",
            "strategy": "1. 仔细阅读题目和选项，确定题目要求和选项的含义。；2. 根据题目和选项的含义，确定需要使用的语法和词汇。"
          },
          {
            "unitId": "q_45",
            "no": "45",
            "answer": "B",
            "locate": "根据上文“while not particularly”以及下文“didn’t belong in a landfill”可推知，此处指虽不贵重但不应丢弃的物品",
            "analysis": "根据上文“while not particularly”以及下文“didn’t belong in a landfill”可推知，此处指虽不贵重但不应丢弃的物品",
            "distractors": "A. conventional 传统的；C. complicated 复杂的；D. tolerable 可容忍的，这些选项的描述与上下文不符",
            "strategy": "1. 仔细阅读题目和选项，确定题目要求和选项的含义。；2. 根据题目和选项的含义，确定需要使用的语法和词汇。"
          },
          {
            "unitId": "q_46",
            "no": "46",
            "answer": "B",
            "locate": "根据上文“I took a picture of the vase”及“additional”可推知，此处指有人索要更多照片",
            "analysis": "根据上文“I took a picture of the vase”及“additional”可推知，此处指有人索要更多照片",
            "distractors": "A. fees 费用；C. receipts 收据；D. models 模型，这些选项的描述与上下文不符",
            "strategy": "1. 仔细阅读题目和选项，确定题目要求和选项的含义。；2. 根据题目和选项的含义，确定需要使用的语法和词汇。"
          },
          {
            "unitId": "q_47",
            "no": "47",
            "answer": "A",
            "locate": "见原文对应段落语境线索",
            "analysis": "根据前文搬家背景及下文“day drew near”可推知，此处指搬家日临近",
            "distractors": "B. pay 支付；C. market 市场；D. work 工作，这些选项的描述与上下文不符",
            "strategy": "1. 仔细阅读题目和选项，确定题目要求和选项的含义。；2. 根据题目和选项的含义，确定需要使用的语法和词汇。"
          },
          {
            "unitId": "q_48",
            "no": "48",
            "answer": "C",
            "locate": "根据上文“I took a picture of the vase and posted it online”以及下文“I hate this vase. Maybe you won’t.”可推知，此处指是重新发布的对花瓶的描述",
            "analysis": "根据上文“I took a picture of the vase and posted it online”以及下文“I hate this vase. Maybe you won’t.”可推知，此处指是重新发布的对花瓶的描述",
            "distractors": "A. warning 警告；B. request 请求；D. reply 回复，这些选项的描述与上下文不符",
            "strategy": "1. 仔细阅读题目和选项，确定题目要求和选项的含义。；2. 根据题目和选项的含义，确定需要使用的语法和词汇。"
          },
          {
            "unitId": "q_49",
            "no": "49",
            "answer": "D",
            "locate": "根据上文“In an instant, a woman raced into my house and left happily with the vase.”以及作者后文持续发帖的行为，可推知，此处指作者受到鼓舞",
            "analysis": "根据上文“In an instant, a woman raced into my house and left happily with the vase.”以及作者后文持续发帖的行为，可推知，此处指作者受到鼓舞",
            "distractors": "A. Confused 困惑的；B. Interested 感兴趣的；C. Disappointed 失望的，这些选项的描述与上下文不符",
            "strategy": "1. 仔细阅读题目和选项，确定题目要求和选项的含义。；2. 根据题目和选项的含义，确定需要使用的语法和词汇。"
          },
          {
            "unitId": "q_50",
            "no": "50",
            "answer": "A",
            "locate": "根据上文“In an instant, a woman raced into my house”以及“My daily posts”和后文的互动，可推知，此处指去作者家里拜访",
            "analysis": "根据上文“In an instant, a woman raced into my house”以及“My daily posts”和后文的互动，可推知，此处指去作者家里拜访",
            "distractors": "B. reports 报告；C. advice 建议；D. money 钱，这些选项的描述与上下文不符",
            "strategy": "1. 仔细阅读题目和选项，确定题目要求和选项的含义。；2. 根据题目和选项的含义，确定需要使用的语法和词汇。"
          },
          {
            "unitId": "q_51",
            "no": "51",
            "answer": "B",
            "locate": "根据上文语境以及下文“the landfill”可推知，此处指作者用免费赠送旧物来代替丢掉旧物垃圾填埋，此处spare引申为“免去”表示免得去垃圾填埋场丢东西",
            "analysis": "根据上文语境以及下文“the landfill”可推知，此处指作者用免费赠送旧物来代替丢掉旧物垃圾填埋，此处spare引申为“免去”表示免得去垃圾填埋场丢东西",
            "distractors": "A. remove 移除；C. find 发现；D. check 检查，这些选项的描述与上下文不符",
            "strategy": "1. 仔细阅读题目和选项，确定题目要求和选项的含义。；2. 根据题目和选项的含义，确定需要使用的语法和词汇。"
          },
          {
            "unitId": "q_52",
            "no": "52",
            "answer": "C",
            "locate": "根据上文“another person I might not otherwise”可推知，此处指免费赠送旧物让原本不会遇见的人感到高兴",
            "analysis": "根据上文“another person I might not otherwise”可推知，此处指免费赠送旧物让原本不会遇见的人感到高兴",
            "distractors": "A. investigated 调查；B. recognized 认出；D. recommended 推荐，这些选项的描述与上下文不符",
            "strategy": "1. 仔细阅读题目和选项，确定题目要求和选项的含义。；2. 根据题目和选项的含义，确定需要使用的语法和词汇。"
          },
          {
            "unitId": "q_53",
            "no": "53",
            "answer": "D",
            "locate": "根据上文“I sit in my apartment today”以及下文“share our small space”可推知，此处指现在拥有的物品",
            "analysis": "结合语境，再根据上文“I sit in my apartment today”以及下文“share our small space”可推知，此处指现在拥有的物品",
            "distractors": "A. giveaways 赠品；B. posts 帖子；C. contributions 贡献，这些选项的描述与上下文不符",
            "strategy": "1. 仔细阅读题目和选项，确定题目要求和选项的含义。；2. 根据题目和选项的含义，确定需要使用的语法和词汇。"
          },
          {
            "unitId": "q_54",
            "no": "54",
            "answer": "A",
            "locate": "根据上文“loving each of the belongings that share our small space.”以及下文“in knowing that, somewhere nearby”可推知，此处指作者免费赠送旧物，也从中获得了快乐",
            "analysis": "结合语境，再根据上文“loving each of the belongings that share our small space.”以及下文“in knowing that, somewhere nearby”可推知，此处指作者免费赠送旧物，也从中获得了快乐",
            "distractors": "B. part 部分；C. care 关心；D. time 时间，这些选项的描述与上下文不符",
            "strategy": "1. 仔细阅读题目和选项，确定题目要求和选项的含义。；2. 根据题目和选项的含义，确定需要使用的语法和词汇。"
          },
          {
            "unitId": "q_55",
            "no": "55",
            "answer": "B",
            "locate": "根据上文“I take joy in knowing that, somewhere nearby”以及下文“something that couldn’t come with us”可推知，此处指他人在欣赏这些作者带不走的，赠予的物品",
            "analysis": "根据上文“I take joy in knowing that, somewhere nearby”以及下文“something that couldn’t come with us”可推知，此处指他人在欣赏这些作者带不走的，赠予的物品",
            "distractors": "A. anticipating 期待；C. delivering 递送；D. withdrawing 撤回，这些选项的描述与上下文不符",
            "strategy": "1. 仔细阅读题目和选项，确定题目要求和选项的含义。；2. 根据题目和选项的含义，确定需要使用的语法和词汇。"
          }
        ],
        "paragraphPairs": [
          {
            "no": "①",
            "en": "One August afternoon, I sat in my kitchen staring at a glass vase that hadn’t seen daylight since my wedding.",
            "cn": "八月的一个下午，我坐在厨房里，盯着一个自从我结婚以来就没见过阳光的玻璃花瓶。"
          },
          {
            "no": "②",
            "en": "My husband and I had just sold our house and we were busy emptying out the beloved home our family had spent 23 years filling up.",
            "cn": "我和丈夫刚刚卖掉了我们的房子，我们正忙着清空我们一家人花了23年时间填满的房子。"
          },
          {
            "no": "③",
            "en": "We had decided on key items for the apartment we were moving to in town, donated what we could, and rented a place to store our supposedly important objects.",
            "cn": "我们已经为即将搬到城里的公寓选定了关键物品，尽可能捐赠了能捐的东西，并租了一个地方来存放我们自认为重要的物品。"
          },
          {
            "no": "④",
            "en": "That left a house still stuffed with things that, while not particularly valuable, didn’t belong in a landfill.",
            "cn": "这使得房子里仍然塞满了那些虽然不是特别值钱，但不应该放在垃圾填埋场的东西。"
          },
          {
            "no": "⑤",
            "en": "I took a picture of the vase and posted it online, for $10.",
            "cn": "我拍了一张花瓶的照片，并以10美元的价格在线发布。"
          },
          {
            "no": "⑥",
            "en": "A couple of messages came in, one wanting additional photos, another asking for a price cut.",
            "cn": "有几条信息进来了，一条想要更多的照片，另一条请求降价。"
          },
          {
            "no": "⑦",
            "en": "As our move day drew near, I settled on a new price ($0) and reposted it.",
            "cn": "随着搬家日的临近，我确定了一个新的价格（0美元）并重新发布了它。"
          },
          {
            "no": "⑧",
            "en": "The description: “I hate this vase. Maybe you won’t.”",
            "cn": "描述：“我讨厌这个花瓶。也许你不会。”"
          },
          {
            "no": "⑨",
            "en": "In an instant, a woman raced into my house and left happily with the vase.",
            "cn": "瞬间，一位女性冲进我的房子，高兴地带着花瓶离开了。"
          },
          {
            "no": "⑩",
            "en": "Encouraged, I posted more.",
            "cn": "受到鼓励，我发布了更多。"
          },
          {
            "no": "⑪",
            "en": "My daily posts and the visits I received became a precious ray of light in the chaos of my house.",
            "cn": "我每天收到的帖子和来我家里的拜访，在我混乱的房子里变成了一束珍贵的光芒。"
          },
          {
            "no": "⑫",
            "en": "Each exchange provided a chance to spare the landfill and to please another person I might not otherwise have encountered.",
            "cn": "每一次交换都提供了一个避免垃圾填埋的机会，也让我得以取悦另一个原本可能不会遇到的人。"
          },
          {
            "no": "⑬",
            "en": "I sit in my apartment today, loving each of the belongings that share our small space.",
            "cn": "今天我坐在我的公寓里，爱着我们小空间里的每一件所有物。"
          },
          {
            "no": "⑭",
            "en": "I take joy in knowing that, somewhere nearby, someone is appreciating something that couldn’t come with us.",
            "cn": "知道就在附近的某个地方，有人正在欣赏着这件无法随我们一起走的东西，我感到很快乐。"
          }
        ],
        "fullTranslation": "八月的一个下午，我坐在厨房里，盯着一个自从我结婚以来就没见过阳光的玻璃花瓶。\n我和丈夫刚刚卖掉了我们的房子，我们正忙着清空我们一家人花了23年时间填满的房子。\n我们已经为即将搬到城里的公寓选定了关键物品，尽可能捐赠了能捐的东西，并租了一个地方来存放我们自认为重要的物品。\n这使得房子里仍然塞满了那些虽然不是特别值钱，但不应该放在垃圾填埋场的东西。\n我拍了一张花瓶的照片，并以10美元的价格在线发布。\n有几条信息进来了，一条想要更多的照片，另一条请求降价。\n随着搬家日的临近，我确定了一个新的价格（0美元）并重新发布了它。\n描述：“我讨厌这个花瓶。也许你不会。”\n瞬间，一位女性冲进我的房子，高兴地带着花瓶离开了。\n受到鼓励，我发布了更多。\n我每天收到的帖子和来我家里的拜访，在我混乱的房子里变成了一束珍贵的光芒。\n每一次交换都提供了一个避免垃圾填埋的机会，也让我得以取悦另一个原本可能不会遇到的人。\n今天我坐在我的公寓里，爱着我们小空间里的每一件所有物。\n知道就在附近的某个地方，有人正在欣赏着这件无法随我们一起走的东西，我感到很快乐。",
        "longSentences": [
          {
            "unitId": "sent_③_3",
            "no": "③",
            "sentence": "We had decided on key items for the apartment we were moving to in town, donated what we could, and rented a place to store our supposedly important objects.",
            "trunk": "We had decided on key items for the apartment，donated what we could，and rented a place to store our supposedly important objects",
            "modifiers": "we were moving to in town（定语从句，修饰the apartment），our supposedly important objects（定语，修饰objects）",
            "grammarTip": "重点把握长难句主干与从句/非谓语修饰层级关系",
            "translation": "我们已经为即将搬到城里的公寓选定了关键物品，尽可能捐赠了能捐的东西，并租了一个地方来存放我们自认为重要的物品。"
          },
          {
            "unitId": "sent_②_2",
            "no": "②",
            "sentence": "My husband and I had just sold our house and we were busy emptying out the beloved home our family had spent 23 years filling up.",
            "trunk": "My husband and I had just sold our house and we were busy emptying out the beloved home",
            "modifiers": "our family had spent 23 years filling up（定语从句，修饰the beloved home）",
            "grammarTip": "重点把握长难句主干与从句/非谓语修饰层级关系",
            "translation": "我和丈夫刚刚卖掉了我们的房子，我们正忙着清空我们一家人花了23年时间填满的房子。"
          },
          {
            "unitId": "sent_⑫_12",
            "no": "⑫",
            "sentence": "Each exchange provided a chance to spare the landfill and to please another person I might not otherwise have encountered.",
            "trunk": "Each exchange provided a chance to spare the landfill and to please another person",
            "modifiers": "I might not otherwise have encountered（定语从句，修饰another person）",
            "grammarTip": "重点把握长难句主干与从句/非谓语修饰层级关系",
            "translation": "每一次交换都提供了一个避免垃圾填埋的机会，也让我得以取悦另一个原本可能不会遇到的人。"
          },
          {
            "unitId": "sent_④_4",
            "no": "④",
            "sentence": "That left a house still stuffed with things that, while not particularly valuable, didn’t belong in a landfill.",
            "trunk": "That left a house still stuffed with things",
            "modifiers": "while not particularly valuable（让步状语），didn’t belong in a landfill（定语从句，修饰things）",
            "grammarTip": "重点把握长难句主干与从句/非谓语修饰层级关系",
            "translation": "这使得房子里仍然塞满了那些虽然不是特别值钱，但不应该放在垃圾填埋场的东西。"
          },
          {
            "unitId": "sent_①_1",
            "no": "①",
            "sentence": "One August afternoon, I sat in my kitchen staring at a glass vase that hadn’t seen daylight since my wedding.",
            "trunk": "I sat in my kitchen staring at a glass vase",
            "modifiers": "One August afternoon（时间状语），that hadn’t seen daylight since my wedding（定语从句，修饰glass vase）",
            "grammarTip": "重点把握长难句主干与从句/非谓语修饰层级关系",
            "translation": "八月的一个下午，我坐在厨房里，盯着一个自从我结婚以来就没见过阳光的玻璃花瓶。"
          },
          {
            "unitId": "sent_⑭_14",
            "no": "⑭",
            "sentence": "I take joy in knowing that, somewhere nearby, someone is appreciating something that couldn’t come with us.",
            "trunk": "I take joy in knowing that someone is appreciating something",
            "modifiers": "somewhere nearby（地点状语），that couldn’t come with us（定语从句，修饰something）",
            "grammarTip": "重点把握长难句主干与从句/非谓语修饰层级关系",
            "translation": "知道就在附近的某个地方，有人正在欣赏着这件无法随我们一起走的东西，我感到很快乐。"
          },
          {
            "unitId": "sent_⑪_11",
            "no": "⑪",
            "sentence": "My daily posts and the visits I received became a precious ray of light in the chaos of my house.",
            "trunk": "My daily posts and the visits I received became a precious ray of light",
            "modifiers": "in the chaos of my house（地点状语）",
            "grammarTip": "重点把握长难句主干与从句/非谓语修饰层级关系",
            "translation": "我每天收到的帖子和来我家里的拜访，在我混乱的房子里变成了一束珍贵的光芒。"
          },
          {
            "unitId": "sent_⑥_6",
            "no": "⑥",
            "sentence": "A couple of messages came in, one wanting additional photos, another asking for a price cut.",
            "trunk": "A couple of messages came in",
            "modifiers": "one wanting additional photos（定语从句，修饰messages），another asking for a price cut（定语从句，修饰messages）",
            "grammarTip": "重点把握长难句主干与从句/非谓语修饰层级关系",
            "translation": "有几条信息进来了，一条想要更多的照片，另一条请求降价。"
          }
        ]
      },
      "histStudy": null,
      "politicsStudy": null,
      "mathStudy": null,
      "diagramSvg": "",
      "imageUrl": "",
      "sourceFileName": "2025年高考英语试卷（全国Ⅰ卷）（解析卷）.docx",
      "reviewStatus": "approved"
    }
  },
  {
    "page": 9,
    "subjectKey": "en",
    "pageTitle": "英语五维精读 · 高考语法填空动词与从句锁点",
    "badge": "第09面 · 美术馆真题语篇",
    "item": {
      "qId": "qb_en25_07_fp_2a375",
      "stage": "senior",
      "subjectKey": "en",
      "subjectLabel": "英语",
      "chapterTitle": "第六章 专题",
      "manualNodeId": "senior_en_c36_i7",
      "manualNodeTitle": "题型7：语法填空",
      "difficulty": "中等",
      "questionType": "填空",
      "stem": "阅读下面短文，在空白处填入 1 个适当的单词或括号内单词的正确形式。\nAn exhibition at the Jiushi Art Museum in Shanghai is featuring artwork inspired by Go, or weiqi in Chinese, ____56____ originated in China more than 4,000 years ago.\nGo is one of ____57____ earliest binary-based (基于二元的) games. The movements of the black and white pieces reflect the basic ideas of Eastern philosophy, according to Tu Ningning, who is in charge of the exhibition.\n“The exhibition brings together Go culture, cutting-edge technology and contemporary art,” says Tu. “We hope ____58____ (present)the rather abstract Go game and AI in a visual context, and initiate dialogues with minimalist art, conceptual art and expressionism.”\n“In a Go game, each move should serve a long-term goal. You try to lead the opponent into your trap and force them to follow your ‘____59____ (guide)’ till they lose,” explains Wang Wei, a Go player among the visitors to the exhibition.\n“The players’ personalities ____60____ (reveal) during the game, and one’s weaknesses are exposed to the opponent,” she adds. “A decent winner always ____61____ (try) to beat the opponent ____62____ no more than one or two points as a gesture (姿态) of respect for the other side. ”\nTu says that the balance between the black and white pieces, the beauty in the ____63____ (strategy) placement of the pieces, ____64____ the energy flow following each move inspired artists to create oil paintings, sculptures, ____65____ (digital) generated pictures and silk-screen prints for the exhibition.",
      "options": [],
      "answer": "56. which  57. the  58. to present  59. guidance  60. are revealed  61. tries  62. by  63. strategic/strategical  64. and  65. digitally",
      "analysis": "【第一部分：逐题答案与正误全析】\n【逐题答案与选项全析】\n56. **正确答案**：which；**为什么填这个词**：本题考查定语从句，引导非限制性定语从句，修饰先行词为Go, or weiqi in Chinese，指物，且关系词代替先行词在从句中作主语，所以用关系代词which引导；**易错干扰排除**：容易误填that或省略关系词，原因是对定语从句的理解不够深入，忽略了which在此处的必要性。\n\n57. **正确答案**：the；**为什么填这个词**：本题考查冠词，形容词最高级前用定冠词the；**易错干扰排除**：可能误填a或省略冠词，原因是对冠词的使用规则不熟悉，特别是在形容词最高级前。\n\n58. **正确答案**：to present；**为什么填这个词**：本题考查非谓语动词，hope to do sth.“希望做某事”，所以此处需用动词present“呈现”的不定式，作宾语；**易错干扰排除**：容易误填present或其他时态的动词，原因是对非谓语动词的理解不够，特别是hope后面跟不定式的结构。\n\n59. **正确答案**：guidance；**为什么填这个词**：本题考查名词，此处作follow的宾语，用名词guidance“引导”，不可数名词；**易错干扰排除**：可能误填guide或其他相关名词，原因是对名词的选择不够准确，特别是在表示抽象概念时。\n\n60. **正确答案**：are revealed；**为什么填这个词**：本题考查动词语态，描述一般事实，时态用一般现在时，且主语The players’ personalities与动词reveal“揭示，显示”为被动关系，所以空处需用一般现在时态的被动语态，主语为复数，be动词用are；**易错干扰排除**：容易误填reveal或其他时态的动词，原因是对动词语态和时态的理解不够，特别是在被动语态的使用上。\n\n61. **正确答案**：tries；**为什么填这个词**：本题考查时态和主谓一致，根据always可知，本句描述一般事实，时态用一般现在时，主语a decent winner为第三人称单数，所以谓语需用try“尽力”的第三人称单数tries；**易错干扰排除**：可能误填try或其他时态的动词，原因是对时态和主谓一致的理解不够，特别是在一般现在时的使用上。\n\n62. **正确答案**：by；**为什么填这个词**：本题考查介词，“by+具体数值”表示“以（某一差值）”，此处指“以一到两分的优势”，符合语境；**易错干扰排除**：容易误填其他介词，原因是对介词的使用规则不熟悉，特别是在表示差值时。\n\n63. **正确答案**：strategic/strategical；**为什么填这个词**：本题考查形容词，此处修饰名词placement，需用形容词strategic或者strategical“战略性的，策略的”，作定语；**易错干扰排除**：可能误填其他形容词，原因是对形容词的选择不够准确，特别是在表示抽象概念时。\n\n64. **正确答案**：and；**为什么填这个词**：本题考查连词，the balance between the black and white pieces, the beauty in the strategic placement of the pieces, the energy flow following each move三者为并列关系，作并列主语，所以空处需用连词and；**易错干扰排除**：容易误填其他连词或省略连词，原因是对连词的使用规则不熟悉，特别是在并列关系的表示上。\n\n65. **正确答案**：digitally；**为什么填这个词**：本题考查副词，此处修饰形容词generated，需用副词digitally“数字地”，作状语；**易错干扰排除**：可能误填其他副词，原因是对副词的选择不够准确，特别是在表示方式时。\n\n【第二部分：语篇深度精读拓展】\n【全篇逐句对照翻译】\n① An exhibition at the Jiushi Art Museum in Shanghai is featuring artwork inspired by Go, or weiqi in Chinese, which originated in China more than 4,000 years ago.\n中文：上海久事美术馆正在举办一场展览，展出的艺术品灵感来自围棋（中文称为“围棋”），它起源4000多年前的中国。\n② Go is one of the earliest binary-based games.\n中文：围棋是最早的基于二元的棋类游戏之一。\n③ The movements of the black and white pieces reflect the basic ideas of Eastern philosophy, according to Tu Ningning, who is in charge of the exhibition.\n中文：根据负责展览的屠宁宁的说法，黑白棋子的移动反映了东方哲学的基本思想。\n④ “The exhibition brings together Go culture, cutting-edge technology and contemporary art,” says Tu.\n中文：屠宁宁说：“展览将围棋文化、尖端技术和当代艺术结合在一起。”\n⑤ “We hope to present the rather abstract Go game and AI in a visual context, and initiate dialogues with minimalist art, conceptual art and expressionism.”\n中文：我们希望在一个视觉语境中呈现相当抽象的围棋游戏和人工智能，并与极简主义艺术、观念艺术和表现主义展开对话。\n⑥ “In a Go game, each move should serve a long-term goal.\n中文：在围棋游戏中，每一步都应该服务于长期目标。\n⑦ You try to lead the opponent into your trap and force them to follow your guidance till they lose,” explains Wang Wei, a Go player among the visitors to the exhibition.\n中文：你试图引导对手进入你的陷阱，迫使他们跟随你的引导直到他们输掉，”参观展览的围棋玩家王伟解释道。\n⑧ “The players’ personalities are revealed during the game, and one’s weaknesses are exposed to the opponent,” she adds.\n中文：她补充说：“玩家的个性在游戏中显露出来，一个人的弱点会暴露给对手。”\n⑨ “A decent winner always tries to beat the opponent by no more than one or two points as a gesture of respect for the other side.\n中文：一个不错的赢家总是尽力以仅仅一两分的优势击败对手，以表示对对方的尊重。\n⑩ Tu says that the balance between the black and white pieces, the beauty in the strategic placement of the pieces, and the energy flow following each move inspired artists to create oil paintings, sculptures, digitally generated pictures and silk-screen prints for the exhibition.\n中文：屠宁宁说，黑白棋子之间的平衡，棋子在策略布局上的美感，以及每一步棋所蕴含的能量流动，都激发了艺术家们为展览创作油画、雕塑、数字生成的图片和丝网版画。\n\n【逐句语法结构详细剖析】\n① - 主干：An exhibition...is featuring artwork...\n   - 修饰成分：which originated in China more than 4,000 years ago（定语从句，修饰artwork）\n② - 主干：Go is one of the earliest binary-based games.\n   - 修饰成分：none\n③ - 主干：The movements...reflect the basic ideas...\n   - 修饰成分：according to Tu Ningning（介词短语，修饰reflect）\n④ - 主干：The exhibition brings together...\n   - 修饰成分：none\n⑤ - 主干：We hope to present...\n   - 修饰成分：to present（不定式短语，作hope的宾语）\n⑥ - 主干：each move should serve a long-term goal.\n   - 修饰成分：none\n⑦ - 主干：You try to lead the opponent...\n   - 修饰成分：till they lose（状语从句，修饰try）\n⑧ - 主干：The players’ personalities are revealed...\n   - 修饰成分：during the game（介词短语，修饰are revealed）\n⑨ - 主干：A decent winner always tries to beat the opponent...\n   - 修饰成分：by no more than one or two points（介词短语，修饰tries）\n⑩ - 主干：the balance...inspired artists to create...\n   - 修饰成分：and the energy flow following each move（并列成分，修饰inspired）\n\n【超初中词汇列表精讲】\n| 单词 | 音标 | 词性 | 本篇中文释义 | 延伸扩展 |\n| --- | --- | --- | --- | --- |\n| originated | /əˈrɪdʒɪneɪtɪd/ | 动词 | 起源 | 同根词：origin（名词），原意为“起源”，近义词：come from，反义词：end |\n| binary-based | /ˈbaɪnəri/ | 形容词 | 基于二元的 | 同根词：binary（名词），原意为“二元的”，近义词：digital，反义词：analog |\n| reflect | /rɪˈflɛkt/ | 动词 | 反映 | 同根词：reflection（名词），原意为“反映”，近义词：represent，反义词：differ |\n| cutting-edge | /ˈkʌtɪŋ edʒ/ | 形容词 | 最先进的 | 同根词：cutting（名词），原意为“切割”，近义词：advanced，反义词：outdated |\n| contemporary | /kənˈtɛmpərəri/ | 形容词 | 当代的 | 同根词：contemporary（名词），原意为“当代人”，近义词：modern，反义词：ancient |\n| initiate | /ɪˈnɪʃieɪt/ | 动词 | 发起 | 同根词：initiation（名词），原意为“入会仪式”，近义词：start，反义词：end |\n| dialogue | /ˈdaɪəlɒɡ/ | 名词 | 对话 | 同根词：dialog（名词），原意为“对话”，近义词：conversation，反义词：monologue |\n| minimalist | /ˈmɪnɪməlɪst/ | 形容词 | 极简主义的 | 同根词：minimal（形容词），原意为“最小的”，近义词：simple，反义词：complex |\n| conceptual | /kənˈsɛptʃʊəl/ | 形容词 | 观念的 | 同根词：concept（名词），原意为“概念”，近义词：abstract，反义词：concrete |\n| expressionism | /ɛkˈsprɛʃənɪzəm/ | 名词 | 表现主义 | 同根词：express（动词），原意为“表达”，近义词：impressionism，反义词：realism |\n| strategy | /ˈstrætɪdʒi/ | 名词 | 策略 | 同根词：strategic（形容词），原意为“战略的”，近义词：tactic，反义词：random |\n| digital | /ˈdɪdʒɪtəl/ | 形容词 | 数字的 | 同根词：digit（名词），原意为“数字”，近义词：electronic，反义词：analog |\n\n【本篇重点语法点专题精讲】\n1. 非谓语动词作定语：在句子中，非谓语动词可以作定语，例如“to present the rather abstract Go game and AI in a visual context”中的“to present”是非谓语动词，作定语修饰“the rather abstract Go game and AI”。\n判断口诀：非谓语动词作定语时，通常用不定式或动名词形式。\n2. 关系代词引导非限制性定语从句：在句子中，关系代词可以引导非限制性定语从句，例如“which originated in China more than 4,000 years ago”中的“which”是关系代词，引导非限制性定语从句。\n判断口诀：关系代词引导非限制性定语从句时，通常用which或that。\n3. 被动语态：在句子中，被动语态可以用来表示动作的承受者，例如“The players’ personalities are revealed during the game”中的“are revealed”是被动语态。\n判断口诀：被动语态通常用be动词加过去分词构成。\n4. 时态和主谓一致：在句子中，时态和主谓一致很重要，例如“A decent winner always tries to beat the opponent by no more than one or two points”中的“tries”是第三人称单数，和主语“A decent winner”一致。\n判断口诀：时态和主谓一致时，通常用对应的动词形式。\n\n【高考实战解题策略】\n1. 仔细阅读题目和选项：在解题时，仔细阅读题目和选项，了解题目的要求和选项的内容。\n2. 确定题目类型：确定题目类型，例如填空题、选择题等，根据题目类型选择相应的解题策略。\n3. 使用语法和词汇知识：使用语法和词汇知识，例如非谓语动词、关系代词、被动语态等，来解题。\n4. 检查答案：检查答案，确保答案的正确性和完整性。",
      "enStudy": {
        "translation": "① An exhibition at the Jiushi Art Museum in Shanghai is featuring artwork inspired by Go, or weiqi in Chinese, which originated in China more than 4,000 years ago.\n中文：上海久事美术馆正在举办一场展览，展出的艺术品灵感来自围棋（中文称为“围棋”），它起源4000多年前的中国。\n\n② Go is one of the earliest binary-based games.\n中文：围棋是最早的基于二元的棋类游戏之一。\n\n③ The movements of the black and white pieces reflect the basic ideas of Eastern philosophy, according to Tu Ningning, who is in charge of the exhibition.\n中文：根据负责展览的屠宁宁的说法，黑白棋子的移动反映了东方哲学的基本思想。\n\n④ “The exhibition brings together Go culture, cutting-edge technology and contemporary art,” says Tu.\n中文：屠宁宁说：“展览将围棋文化、尖端技术和当代艺术结合在一起。”\n\n⑤ “We hope to present the rather abstract Go game and AI in a visual context, and initiate dialogues with minimalist art, conceptual art and expressionism.”\n中文：我们希望在一个视觉语境中呈现相当抽象的围棋游戏和人工智能，并与极简主义艺术、观念艺术和表现主义展开对话。\n\n⑥ “In a Go game, each move should serve a long-term goal.\n中文：在围棋游戏中，每一步都应该服务于长期目标。\n\n⑦ You try to lead the opponent into your trap and force them to follow your guidance till they lose,” explains Wang Wei, a Go player among the visitors to the exhibition.\n中文：你试图引导对手进入你的陷阱，迫使他们跟随你的引导直到他们输掉，”参观展览的围棋玩家王伟解释道。\n\n⑧ “The players’ personalities are revealed during the game, and one’s weaknesses are exposed to the opponent,” she adds.\n中文：她补充说：“玩家的个性在游戏中显露出来，一个人的弱点会暴露给对手。”\n\n⑨ “A decent winner always tries to beat the opponent by no more than one or two points as a gesture of respect for the other side.\n中文：一个不错的赢家总是尽力以仅仅一两分的优势击败对手，以表示对对方的尊重。\n\n⑩ Tu says that the balance between the black and white pieces, the beauty in the strategic placement of the pieces, and the energy flow following each move inspired artists to create oil paintings, sculptures, digitally generated pictures and silk-screen prints for the exhibition.\n中文：屠宁宁说，黑白棋子之间的平衡，棋子在策略布局上的美感，以及每一步棋所蕴含的能量流动，都激发了艺术家们为展览创作油画、雕塑、数字生成的图片和丝网版画。",
        "deepAnalysis": "【第一部分：逐题答案与正误全析】\n【逐题答案与选项全析】\n56. **正确答案**：which；**为什么填这个词**：本题考查定语从句，引导非限制性定语从句，修饰先行词为Go, or weiqi in Chinese，指物，且关系词代替先行词在从句中作主语，所以用关系代词which引导；**易错干扰排除**：容易误填that或省略关系词，原因是对定语从句的理解不够深入，忽略了which在此处的必要性。\n\n57. **正确答案**：the；**为什么填这个词**：本题考查冠词，形容词最高级前用定冠词the；**易错干扰排除**：可能误填a或省略冠词，原因是对冠词的使用规则不熟悉，特别是在形容词最高级前。\n\n58. **正确答案**：to present；**为什么填这个词**：本题考查非谓语动词，hope to do sth.“希望做某事”，所以此处需用动词present“呈现”的不定式，作宾语；**易错干扰排除**：容易误填present或其他时态的动词，原因是对非谓语动词的理解不够，特别是hope后面跟不定式的结构。\n\n59. **正确答案**：guidance；**为什么填这个词**：本题考查名词，此处作follow的宾语，用名词guidance“引导”，不可数名词；**易错干扰排除**：可能误填guide或其他相关名词，原因是对名词的选择不够准确，特别是在表示抽象概念时。\n\n60. **正确答案**：are revealed；**为什么填这个词**：本题考查动词语态，描述一般事实，时态用一般现在时，且主语The players’ personalities与动词reveal“揭示，显示”为被动关系，所以空处需用一般现在时态的被动语态，主语为复数，be动词用are；**易错干扰排除**：容易误填reveal或其他时态的动词，原因是对动词语态和时态的理解不够，特别是在被动语态的使用上。\n\n61. **正确答案**：tries；**为什么填这个词**：本题考查时态和主谓一致，根据always可知，本句描述一般事实，时态用一般现在时，主语a decent winner为第三人称单数，所以谓语需用try“尽力”的第三人称单数tries；**易错干扰排除**：可能误填try或其他时态的动词，原因是对时态和主谓一致的理解不够，特别是在一般现在时的使用上。\n\n62. **正确答案**：by；**为什么填这个词**：本题考查介词，“by+具体数值”表示“以（某一差值）”，此处指“以一到两分的优势”，符合语境；**易错干扰排除**：容易误填其他介词，原因是对介词的使用规则不熟悉，特别是在表示差值时。\n\n63. **正确答案**：strategic/strategical；**为什么填这个词**：本题考查形容词，此处修饰名词placement，需用形容词strategic或者strategical“战略性的，策略的”，作定语；**易错干扰排除**：可能误填其他形容词，原因是对形容词的选择不够准确，特别是在表示抽象概念时。\n\n64. **正确答案**：and；**为什么填这个词**：本题考查连词，the balance between the black and white pieces, the beauty in the strategic placement of the pieces, the energy flow following each move三者为并列关系，作并列主语，所以空处需用连词and；**易错干扰排除**：容易误填其他连词或省略连词，原因是对连词的使用规则不熟悉，特别是在并列关系的表示上。\n\n65. **正确答案**：digitally；**为什么填这个词**：本题考查副词，此处修饰形容词generated，需用副词digitally“数字地”，作状语；**易错干扰排除**：可能误填其他副词，原因是对副词的选择不够准确，特别是在表示方式时。\n\n【第二部分：语篇深度精读拓展】\n【全篇逐句对照翻译】\n① An exhibition at the Jiushi Art Museum in Shanghai is featuring artwork inspired by Go, or weiqi in Chinese, which originated in China more than 4,000 years ago.\n中文：上海久事美术馆正在举办一场展览，展出的艺术品灵感来自围棋（中文称为“围棋”），它起源4000多年前的中国。\n② Go is one of the earliest binary-based games.\n中文：围棋是最早的基于二元的棋类游戏之一。\n③ The movements of the black and white pieces reflect the basic ideas of Eastern philosophy, according to Tu Ningning, who is in charge of the exhibition.\n中文：根据负责展览的屠宁宁的说法，黑白棋子的移动反映了东方哲学的基本思想。\n④ “The exhibition brings together Go culture, cutting-edge technology and contemporary art,” says Tu.\n中文：屠宁宁说：“展览将围棋文化、尖端技术和当代艺术结合在一起。”\n⑤ “We hope to present the rather abstract Go game and AI in a visual context, and initiate dialogues with minimalist art, conceptual art and expressionism.”\n中文：我们希望在一个视觉语境中呈现相当抽象的围棋游戏和人工智能，并与极简主义艺术、观念艺术和表现主义展开对话。\n⑥ “In a Go game, each move should serve a long-term goal.\n中文：在围棋游戏中，每一步都应该服务于长期目标。\n⑦ You try to lead the opponent into your trap and force them to follow your guidance till they lose,” explains Wang Wei, a Go player among the visitors to the exhibition.\n中文：你试图引导对手进入你的陷阱，迫使他们跟随你的引导直到他们输掉，”参观展览的围棋玩家王伟解释道。\n⑧ “The players’ personalities are revealed during the game, and one’s weaknesses are exposed to the opponent,” she adds.\n中文：她补充说：“玩家的个性在游戏中显露出来，一个人的弱点会暴露给对手。”\n⑨ “A decent winner always tries to beat the opponent by no more than one or two points as a gesture of respect for the other side.\n中文：一个不错的赢家总是尽力以仅仅一两分的优势击败对手，以表示对对方的尊重。\n⑩ Tu says that the balance between the black and white pieces, the beauty in the strategic placement of the pieces, and the energy flow following each move inspired artists to create oil paintings, sculptures, digitally generated pictures and silk-screen prints for the exhibition.\n中文：屠宁宁说，黑白棋子之间的平衡，棋子在策略布局上的美感，以及每一步棋所蕴含的能量流动，都激发了艺术家们为展览创作油画、雕塑、数字生成的图片和丝网版画。\n\n【逐句语法结构详细剖析】\n① - 主干：An exhibition...is featuring artwork...\n   - 修饰成分：which originated in China more than 4,000 years ago（定语从句，修饰artwork）\n② - 主干：Go is one of the earliest binary-based games.\n   - 修饰成分：none\n③ - 主干：The movements...reflect the basic ideas...\n   - 修饰成分：according to Tu Ningning（介词短语，修饰reflect）\n④ - 主干：The exhibition brings together...\n   - 修饰成分：none\n⑤ - 主干：We hope to present...\n   - 修饰成分：to present（不定式短语，作hope的宾语）\n⑥ - 主干：each move should serve a long-term goal.\n   - 修饰成分：none\n⑦ - 主干：You try to lead the opponent...\n   - 修饰成分：till they lose（状语从句，修饰try）\n⑧ - 主干：The players’ personalities are revealed...\n   - 修饰成分：during the game（介词短语，修饰are revealed）\n⑨ - 主干：A decent winner always tries to beat the opponent...\n   - 修饰成分：by no more than one or two points（介词短语，修饰tries）\n⑩ - 主干：the balance...inspired artists to create...\n   - 修饰成分：and the energy flow following each move（并列成分，修饰inspired）\n\n【超初中词汇列表精讲】\n| 单词 | 音标 | 词性 | 本篇中文释义 | 延伸扩展 |\n| --- | --- | --- | --- | --- |\n| originated | /əˈrɪdʒɪneɪtɪd/ | 动词 | 起源 | 同根词：origin（名词），原意为“起源”，近义词：come from，反义词：end |\n| binary-based | /ˈbaɪnəri/ | 形容词 | 基于二元的 | 同根词：binary（名词），原意为“二元的”，近义词：digital，反义词：analog |\n| reflect | /rɪˈflɛkt/ | 动词 | 反映 | 同根词：reflection（名词），原意为“反映”，近义词：represent，反义词：differ |\n| cutting-edge | /ˈkʌtɪŋ edʒ/ | 形容词 | 最先进的 | 同根词：cutting（名词），原意为“切割”，近义词：advanced，反义词：outdated |\n| contemporary | /kənˈtɛmpərəri/ | 形容词 | 当代的 | 同根词：contemporary（名词），原意为“当代人”，近义词：modern，反义词：ancient |\n| initiate | /ɪˈnɪʃieɪt/ | 动词 | 发起 | 同根词：initiation（名词），原意为“入会仪式”，近义词：start，反义词：end |\n| dialogue | /ˈdaɪəlɒɡ/ | 名词 | 对话 | 同根词：dialog（名词），原意为“对话”，近义词：conversation，反义词：monologue |\n| minimalist | /ˈmɪnɪməlɪst/ | 形容词 | 极简主义的 | 同根词：minimal（形容词），原意为“最小的”，近义词：simple，反义词：complex |\n| conceptual | /kənˈsɛptʃʊəl/ | 形容词 | 观念的 | 同根词：concept（名词），原意为“概念”，近义词：abstract，反义词：concrete |\n| expressionism | /ɛkˈsprɛʃənɪzəm/ | 名词 | 表现主义 | 同根词：express（动词），原意为“表达”，近义词：impressionism，反义词：realism |\n| strategy | /ˈstrætɪdʒi/ | 名词 | 策略 | 同根词：strategic（形容词），原意为“战略的”，近义词：tactic，反义词：random |\n| digital | /ˈdɪdʒɪtəl/ | 形容词 | 数字的 | 同根词：digit（名词），原意为“数字”，近义词：electronic，反义词：analog |\n\n【本篇重点语法点专题精讲】\n1. 非谓语动词作定语：在句子中，非谓语动词可以作定语，例如“to present the rather abstract Go game and AI in a visual context”中的“to present”是非谓语动词，作定语修饰“the rather abstract Go game and AI”。\n判断口诀：非谓语动词作定语时，通常用不定式或动名词形式。\n2. 关系代词引导非限制性定语从句：在句子中，关系代词可以引导非限制性定语从句，例如“which originated in China more than 4,000 years ago”中的“which”是关系代词，引导非限制性定语从句。\n判断口诀：关系代词引导非限制性定语从句时，通常用which或that。\n3. 被动语态：在句子中，被动语态可以用来表示动作的承受者，例如“The players’ personalities are revealed during the game”中的“are revealed”是被动语态。\n判断口诀：被动语态通常用be动词加过去分词构成。\n4. 时态和主谓一致：在句子中，时态和主谓一致很重要，例如“A decent winner always tries to beat the opponent by no more than one or two points”中的“tries”是第三人称单数，和主语“A decent winner”一致。\n判断口诀：时态和主谓一致时，通常用对应的动词形式。\n\n【高考实战解题策略】\n1. 仔细阅读题目和选项：在解题时，仔细阅读题目和选项，了解题目的要求和选项的内容。\n2. 确定题目类型：确定题目类型，例如填空题、选择题等，根据题目类型选择相应的解题策略。\n3. 使用语法和词汇知识：使用语法和词汇知识，例如非谓语动词、关系代词、被动语态等，来解题。\n4. 检查答案：检查答案，确保答案的正确性和完整性。",
        "vocabHandout": [
          {
            "word": "exhibition",
            "phoneticPosMeaning": "/ˌeksɪˈbɪʃən/ n. 展览",
            "wordFamily": "exhibit, exhibitor, exhibiting",
            "synonyms": "show, display, fair",
            "confusable": "expedition, exploration",
            "etymology": "前缀 ex-（表“向外/超出”） + 后缀 -tion/-sion（抽象名词后缀）辅助拆词记忆",
            "polysemy": "注意在高考语篇中结合上下文搭配体会该词的语境引申义与情感色彩"
          },
          {
            "word": "inspire",
            "phoneticPosMeaning": "/ɪnˈspaɪə/ v. 激发,启发",
            "wordFamily": "inspired, inspiring, inspiration",
            "synonyms": "motivate, stimulate, encourage",
            "confusable": "expire, expiree",
            "etymology": "前缀 in-/im-（表“向内/否定”）辅助拆词记忆",
            "polysemy": "注意在高考语篇中结合上下文搭配体会该词的语境引申义与情感色彩"
          },
          {
            "word": "binary",
            "phoneticPosMeaning": "/ˈbaɪnəri/ adj. 二进制的",
            "wordFamily": "binarize, binarity, binary",
            "synonyms": "digital, dual, twofold",
            "confusable": "decimal, decimalize",
            "etymology": "核心词根词块 “binary”：建议结合语境例句与同根派生家族整体记忆",
            "polysemy": "注意在高考语篇中结合上下文搭配体会该词的语境引申义与情感色彩"
          },
          {
            "word": "initiate",
            "phoneticPosMeaning": "/ɪˈnɪʃɪeɪt/ v. 发起,启动",
            "wordFamily": "initiated, initiating, initiation",
            "synonyms": "start, begin, launch",
            "confusable": "terminate, terminatee",
            "etymology": "前缀 in-/im-（表“向内/否定”）辅助拆词记忆",
            "polysemy": "注意在高考语篇中结合上下文搭配体会该词的语境引申义与情感色彩"
          },
          {
            "word": "gesture",
            "phoneticPosMeaning": "/ˈdʒestʃə/ n. 姿态,手势",
            "wordFamily": "gestured, gesturing, gestural",
            "synonyms": "motion, movement, action",
            "confusable": "posture, postural",
            "etymology": "核心词根词块 “gesture”：建议结合语境例句与同根派生家族整体记忆",
            "polysemy": "注意在高考语篇中结合上下文搭配体会该词的语境引申义与情感色彩"
          },
          {
            "word": "decent",
            "phoneticPosMeaning": "/ˈdiːsnt/ adj. 体面的,得体的",
            "wordFamily": "decency, decently, indecent",
            "synonyms": "proper, respectable, polite",
            "confusable": "descent, descendant",
            "etymology": "前缀 de-（表“去除/向下”）辅助拆词记忆",
            "polysemy": "注意在高考语篇中结合上下文搭配体会该词的语境引申义与情感色彩"
          },
          {
            "word": "digital",
            "phoneticPosMeaning": "/ˈdɪdʒɪtəl/ adj. 数字的",
            "wordFamily": "digitally, digitize, digitization",
            "synonyms": "electronic, virtual, online",
            "confusable": "analog, analogue",
            "etymology": "digit（手指/数字）+ -al（形容词后缀）→ 数字的、数码的",
            "polysemy": "派生副词 digitally 常考与过去分词搭配（digitally generated pictures）"
          }
        ],
        "meta": {
          "year": "2025",
          "paperType": "新课标Ⅰ卷 / 全国Ⅰ卷",
          "paperTitle": "2025年普通高等学校招生全国统一考试（全国Ⅰ卷·英语）",
          "category": "语法填空",
          "genre": "围棋艺术文化说明文"
        },
        "questionAnalyses": [
          {
            "unitId": "q_56",
            "no": "56",
            "answer": "which",
            "locate": "紧扣空所在完整句子主干与提示词结构",
            "analysis": "本题考查定语从句，引导非限制性定语从句，修饰先行词为Go, or weiqi in Chinese，指物，且关系词代替先行词在从句中作主语，所以用关系代词which引导",
            "distractors": "容易误填that或省略关系词，原因是对定语从句的理解不够深入，忽略了which在此处的必要性",
            "strategy": "1. 仔细阅读题目和选项：在解题时，仔细阅读题目和选项，了解题目的要求和选项的内容。；2. 确定题目类型：确定题目类型，例如填空题、选择题等，根据题目类型选择相应的解题策略。"
          },
          {
            "unitId": "q_57",
            "no": "57",
            "answer": "the",
            "locate": "紧扣空所在完整句子主干与提示词结构",
            "analysis": "本题考查冠词，形容词最高级前用定冠词the",
            "distractors": "可能误填a或省略冠词，原因是对冠词的使用规则不熟悉，特别是在形容词最高级前",
            "strategy": "1. 仔细阅读题目和选项：在解题时，仔细阅读题目和选项，了解题目的要求和选项的内容。；2. 确定题目类型：确定题目类型，例如填空题、选择题等，根据题目类型选择相应的解题策略。"
          },
          {
            "unitId": "q_58",
            "no": "58",
            "answer": "to present",
            "locate": "紧扣空所在完整句子主干与提示词结构",
            "analysis": "本题考查非谓语动词，hope to do sth.“希望做某事”，所以此处需用动词present“呈现”的不定式，作宾语",
            "distractors": "容易误填present或其他时态的动词，原因是对非谓语动词的理解不够，特别是hope后面跟不定式的结构",
            "strategy": "1. 仔细阅读题目和选项：在解题时，仔细阅读题目和选项，了解题目的要求和选项的内容。；2. 确定题目类型：确定题目类型，例如填空题、选择题等，根据题目类型选择相应的解题策略。"
          },
          {
            "unitId": "q_59",
            "no": "59",
            "answer": "guidance",
            "locate": "紧扣空所在完整句子主干与提示词结构",
            "analysis": "本题考查名词，此处作follow的宾语，用名词guidance“引导”，不可数名词",
            "distractors": "可能误填guide或其他相关名词，原因是对名词的选择不够准确，特别是在表示抽象概念时",
            "strategy": "1. 仔细阅读题目和选项：在解题时，仔细阅读题目和选项，了解题目的要求和选项的内容。；2. 确定题目类型：确定题目类型，例如填空题、选择题等，根据题目类型选择相应的解题策略。"
          },
          {
            "unitId": "q_60",
            "no": "60",
            "answer": "are revealed",
            "locate": "紧扣空所在完整句子主干与提示词结构",
            "analysis": "本题考查动词语态，描述一般事实，时态用一般现在时，且主语The players’ personalities与动词reveal“揭示，显示”为被动关系，所以空处需用一般现在时态的被动语态，主语为复数，be动词用are",
            "distractors": "容易误填reveal或其他时态的动词，原因是对动词语态和时态的理解不够，特别是在被动语态的使用上",
            "strategy": "1. 仔细阅读题目和选项：在解题时，仔细阅读题目和选项，了解题目的要求和选项的内容。；2. 确定题目类型：确定题目类型，例如填空题、选择题等，根据题目类型选择相应的解题策略。"
          },
          {
            "unitId": "q_61",
            "no": "61",
            "answer": "tries",
            "locate": "紧扣空所在完整句子主干与提示词结构",
            "analysis": "本题考查时态和主谓一致，根据always可知，本句描述一般事实，时态用一般现在时，主语a decent winner为第三人称单数，所以谓语需用try“尽力”的第三人称单数tries",
            "distractors": "可能误填try或其他时态的动词，原因是对时态和主谓一致的理解不够，特别是在一般现在时的使用上",
            "strategy": "1. 仔细阅读题目和选项：在解题时，仔细阅读题目和选项，了解题目的要求和选项的内容。；2. 确定题目类型：确定题目类型，例如填空题、选择题等，根据题目类型选择相应的解题策略。"
          },
          {
            "unitId": "q_62",
            "no": "62",
            "answer": "by",
            "locate": "紧扣空所在完整句子主干与提示词结构",
            "analysis": "本题考查介词，“by+具体数值”表示“以（某一差值）”，此处指“以一到两分的优势”，符合语境",
            "distractors": "容易误填其他介词，原因是对介词的使用规则不熟悉，特别是在表示差值时",
            "strategy": "1. 仔细阅读题目和选项：在解题时，仔细阅读题目和选项，了解题目的要求和选项的内容。；2. 确定题目类型：确定题目类型，例如填空题、选择题等，根据题目类型选择相应的解题策略。"
          },
          {
            "unitId": "q_63",
            "no": "63",
            "answer": "strategic/strategical",
            "locate": "紧扣空所在完整句子主干与提示词结构",
            "analysis": "本题考查形容词，此处修饰名词placement，需用形容词strategic或者strategical“战略性的，策略的”，作定语",
            "distractors": "可能误填其他形容词，原因是对形容词的选择不够准确，特别是在表示抽象概念时",
            "strategy": "1. 仔细阅读题目和选项：在解题时，仔细阅读题目和选项，了解题目的要求和选项的内容。；2. 确定题目类型：确定题目类型，例如填空题、选择题等，根据题目类型选择相应的解题策略。"
          },
          {
            "unitId": "q_64",
            "no": "64",
            "answer": "and",
            "locate": "紧扣空所在完整句子主干与提示词结构",
            "analysis": "本题考查连词，the balance between the black and white pieces, the beauty in the strategic placement of the pieces, the energy flow following each move三者为并列关系，作并列主语，所以空处需用连词and",
            "distractors": "容易误填其他连词或省略连词，原因是对连词的使用规则不熟悉，特别是在并列关系的表示上",
            "strategy": "1. 仔细阅读题目和选项：在解题时，仔细阅读题目和选项，了解题目的要求和选项的内容。；2. 确定题目类型：确定题目类型，例如填空题、选择题等，根据题目类型选择相应的解题策略。"
          },
          {
            "unitId": "q_65",
            "no": "65",
            "answer": "digitally",
            "locate": "紧扣空所在完整句子主干与提示词结构",
            "analysis": "本题考查副词，此处修饰形容词generated，需用副词digitally“数字地”，作状语",
            "distractors": "可能误填其他副词，原因是对副词的选择不够准确，特别是在表示方式时",
            "strategy": "1. 仔细阅读题目和选项：在解题时，仔细阅读题目和选项，了解题目的要求和选项的内容。；2. 确定题目类型：确定题目类型，例如填空题、选择题等，根据题目类型选择相应的解题策略。"
          }
        ],
        "paragraphPairs": [
          {
            "no": "①",
            "en": "An exhibition at the Jiushi Art Museum in Shanghai is featuring artwork inspired by Go, or weiqi in Chinese, which originated in China more than 4,000 years ago.",
            "cn": "上海久事美术馆正在举办一场展览，展出的艺术品灵感来自围棋（中文称为“围棋”），它起源4000多年前的中国。"
          },
          {
            "no": "②",
            "en": "Go is one of the earliest binary-based games.",
            "cn": "围棋是最早的基于二元的棋类游戏之一。"
          },
          {
            "no": "③",
            "en": "The movements of the black and white pieces reflect the basic ideas of Eastern philosophy, according to Tu Ningning, who is in charge of the exhibition.",
            "cn": "根据负责展览的屠宁宁的说法，黑白棋子的移动反映了东方哲学的基本思想。"
          },
          {
            "no": "④",
            "en": "“The exhibition brings together Go culture, cutting-edge technology and contemporary art,” says Tu.",
            "cn": "屠宁宁说：“展览将围棋文化、尖端技术和当代艺术结合在一起。”"
          },
          {
            "no": "⑤",
            "en": "“We hope to present the rather abstract Go game and AI in a visual context, and initiate dialogues with minimalist art, conceptual art and expressionism.”",
            "cn": "我们希望在一个视觉语境中呈现相当抽象的围棋游戏和人工智能，并与极简主义艺术、观念艺术和表现主义展开对话。"
          },
          {
            "no": "⑥",
            "en": "“In a Go game, each move should serve a long-term goal.",
            "cn": "在围棋游戏中，每一步都应该服务于长期目标。"
          },
          {
            "no": "⑦",
            "en": "You try to lead the opponent into your trap and force them to follow your guidance till they lose,” explains Wang Wei, a Go player among the visitors to the exhibition.",
            "cn": "你试图引导对手进入你的陷阱，迫使他们跟随你的引导直到他们输掉，”参观展览的围棋玩家王伟解释道。"
          },
          {
            "no": "⑧",
            "en": "“The players’ personalities are revealed during the game, and one’s weaknesses are exposed to the opponent,” she adds.",
            "cn": "她补充说：“玩家的个性在游戏中显露出来，一个人的弱点会暴露给对手。”"
          },
          {
            "no": "⑨",
            "en": "“A decent winner always tries to beat the opponent by no more than one or two points as a gesture of respect for the other side.",
            "cn": "一个不错的赢家总是尽力以仅仅一两分的优势击败对手，以表示对对方的尊重。"
          },
          {
            "no": "⑩",
            "en": "Tu says that the balance between the black and white pieces, the beauty in the strategic placement of the pieces, and the energy flow following each move inspired artists to create oil paintings, sculptures, digitally generated pictures and silk-screen prints for the exhibition.",
            "cn": "屠宁宁说，黑白棋子之间的平衡，棋子在策略布局上的美感，以及每一步棋所蕴含的能量流动，都激发了艺术家们为展览创作油画、雕塑、数字生成的图片和丝网版画。"
          }
        ],
        "fullTranslation": "上海久事美术馆正在举办一场展览，展出的艺术品灵感来自围棋（中文称为“围棋”），它起源4000多年前的中国。\n围棋是最早的基于二元的棋类游戏之一。\n根据负责展览的屠宁宁的说法，黑白棋子的移动反映了东方哲学的基本思想。\n屠宁宁说：“展览将围棋文化、尖端技术和当代艺术结合在一起。”\n我们希望在一个视觉语境中呈现相当抽象的围棋游戏和人工智能，并与极简主义艺术、观念艺术和表现主义展开对话。\n在围棋游戏中，每一步都应该服务于长期目标。\n你试图引导对手进入你的陷阱，迫使他们跟随你的引导直到他们输掉，”参观展览的围棋玩家王伟解释道。\n她补充说：“玩家的个性在游戏中显露出来，一个人的弱点会暴露给对手。”\n一个不错的赢家总是尽力以仅仅一两分的优势击败对手，以表示对对方的尊重。\n屠宁宁说，黑白棋子之间的平衡，棋子在策略布局上的美感，以及每一步棋所蕴含的能量流动，都激发了艺术家们为展览创作油画、雕塑、数字生成的图片和丝网版画。",
        "longSentences": [
          {
            "unitId": "sent_⑩_10",
            "no": "⑩",
            "sentence": "- 主干：the balance...inspired artists to create...",
            "trunk": "提取句子主谓宾核心主干",
            "modifiers": "and the energy flow following each move（并列成分，修饰inspired）",
            "grammarTip": "重点把握长难句主干与从句/非谓语修饰层级关系",
            "translation": "屠宁宁说，黑白棋子之间的平衡，棋子在策略布局上的美感，以及每一步棋所蕴含的能量流动，都激发了艺术家们为展览创作油画、雕塑、数字生成的图片和丝网版画。"
          },
          {
            "unitId": "sent_①_1",
            "no": "①",
            "sentence": "- 主干：An exhibition...is featuring artwork...",
            "trunk": "提取句子主谓宾核心主干",
            "modifiers": "which originated in China more than 4,000 years ago（定语从句，修饰artwork）",
            "grammarTip": "重点把握长难句主干与从句/非谓语修饰层级关系",
            "translation": "上海久事美术馆正在举办一场展览，展出的艺术品灵感来自围棋（中文称为“围棋”），它起源4000多年前的中国。"
          },
          {
            "unitId": "sent_⑦_7",
            "no": "⑦",
            "sentence": "- 主干：You try to lead the opponent...",
            "trunk": "提取句子主谓宾核心主干",
            "modifiers": "till they lose（状语从句，修饰try）",
            "grammarTip": "重点把握长难句主干与从句/非谓语修饰层级关系",
            "translation": "你试图引导对手进入你的陷阱，迫使他们跟随你的引导直到他们输掉，”参观展览的围棋玩家王伟解释道。"
          },
          {
            "unitId": "sent_⑤_5",
            "no": "⑤",
            "sentence": "- 主干：We hope to present...",
            "trunk": "提取句子主谓宾核心主干",
            "modifiers": "to present（不定式短语，作hope的宾语）",
            "grammarTip": "重点把握长难句主干与从句/非谓语修饰层级关系",
            "translation": "我们希望在一个视觉语境中呈现相当抽象的围棋游戏和人工智能，并与极简主义艺术、观念艺术和表现主义展开对话。"
          },
          {
            "unitId": "sent_⑨_9",
            "no": "⑨",
            "sentence": "- 主干：A decent winner always tries to beat the opponent...",
            "trunk": "提取句子主谓宾核心主干",
            "modifiers": "by no more than one or two points（介词短语，修饰tries）",
            "grammarTip": "巩固基础句型结构与词块搭配",
            "translation": "一个不错的赢家总是尽力以仅仅一两分的优势击败对手，以表示对对方的尊重。"
          },
          {
            "unitId": "sent_②_2",
            "no": "②",
            "sentence": "- 主干：Go is one of the earliest binary-based games.",
            "trunk": "提取句子主谓宾核心主干",
            "modifiers": "none",
            "grammarTip": "巩固基础句型结构与词块搭配",
            "translation": "围棋是最早的基于二元的棋类游戏之一。"
          },
          {
            "unitId": "sent_③_3",
            "no": "③",
            "sentence": "- 主干：The movements...reflect the basic ideas...",
            "trunk": "提取句子主谓宾核心主干",
            "modifiers": "according to Tu Ningning（介词短语，修饰reflect）",
            "grammarTip": "巩固基础句型结构与词块搭配",
            "translation": "根据负责展览的屠宁宁的说法，黑白棋子的移动反映了东方哲学的基本思想。"
          },
          {
            "unitId": "sent_⑧_8",
            "no": "⑧",
            "sentence": "- 主干：The players’ personalities are revealed...",
            "trunk": "提取句子主谓宾核心主干",
            "modifiers": "during the game（介词短语，修饰are revealed）",
            "grammarTip": "巩固基础句型结构与词块搭配",
            "translation": "她补充说：“玩家的个性在游戏中显露出来，一个人的弱点会暴露给对手。”"
          }
        ]
      },
      "histStudy": null,
      "politicsStudy": null,
      "mathStudy": null,
      "diagramSvg": "",
      "imageUrl": "",
      "sourceFileName": "2025年高考英语试卷（全国Ⅰ卷）（解析卷）.docx",
      "reviewStatus": "approved"
    }
  },
  {
    "page": 10,
    "subjectKey": "hist",
    "pageTitle": "历史六维拆解 · 近代制度变革选择题排雷",
    "badge": "第10面 · 选择题四步排雷实录",
    "item": {
      "qId": "qb_hist_fp_46c1675305df52a5_c21_i17",
      "stage": "senior",
      "subjectKey": "hist",
      "subjectLabel": "历史",
      "chapterTitle": "专题21 政治制度",
      "manualNodeId": "senior_hist_c21_i17",
      "manualNodeTitle": "【第4课中国历代变法和改革】知识2 中国近代的改革探索",
      "difficulty": "基础",
      "questionType": "选择",
      "stem": "1908年，清政府颁布《钦定宪法大纲》。其中既规定“君上有统治国家之大权”，又规定“臣民于法律范围以内，所有言论、著作、出版及集会、结社等事，均准其自由”。同一文件并列这两类规定，最能反映清末预备立宪面临的哪一矛盾？",
      "options": [
        "A. 引入近代权利规范与维护君主统治大权之间的矛盾",
        "B. 确立议会主权与保留君主礼仪地位之间的矛盾",
        "C. 建立共和政体与继续承认君主政治特权之间的矛盾",
        "D. 扩大地方自治权限与加强中央行政集权之间的矛盾"
      ],
      "answer": "A",
      "analysis": "【思路判定：时空+事件双维推理】第一步，圈出“1908年”“清政府”和《钦定宪法大纲》，锁定清末预备立宪。再辨认两类条款的主体：前者是掌握统治大权的君主，后者是在法律范围内享有若干自由的臣民。“既……又……”提示要比较同一文件的两面。\n【时空与背景】《辛丑条约》签订后，清廷面临沉重的财政压力和日益严重的统治危机。随着立宪思潮传播，部分官员和士绅要求借助宪法、议会推进政治改革。清廷转向预备立宪，既是对改革呼声的回应，也意在缓和统治危机、延续王朝统治。\n【人物/举措/影响】清廷是改革的主导者；载泽等出洋大臣参与考察外国政治制度；以张謇等人为代表的立宪派在朝廷之外推动立宪。；清廷先派大臣出洋考察，继而宣布预备立宪，并于1908年公布《钦定宪法大纲》。大纲一方面规定君主在法律批准、官员任免等方面的权力，另一方面列出臣民在法律范围内享有的若干自由；列出权利条款不等于实行议会主权。；预备立宪使宪法、议会和臣民权利进入清末制度实践与公共讨论，但未使议会取得国家最高权力。评价时既不能抹去这些制度变化，也不能把公布权利条款等同于权利已经得到充分保障，更不能据此认定君主统治已经结束。\n【关联时间线】1905年 清廷派遣载泽等五大臣出洋考察政治 → 1908年 清政府颁布《钦定宪法大纲》 → 1911年 清政府成立责任内阁，皇族成员占据多数席位 → 1912年 中华民国成立，随后颁布《中华民国临时约法》\n【人教版教材溯源】统编版《选择性必修1·国家制度与社会治理》第4课 中国历代变法和改革（约第24—25页（以统编版教材实际印次为准））\n【思维排除】第三步，A项把臣民自由条款与君主大权条款放在一起，准确概括了引入近代权利规范与维持旧有权力结构之间的张力。B项把预备立宪误读为议会主权已经确立，与君主仍掌握统治大权的规定相反。C项把辛亥革命后建立的共和政体提前到1908年，属于时序错位。D项混淆了制度矛盾的层次：材料讨论的是君权和臣民权利，不是中央与地方之间的行政权限划分。",
      "enStudy": null,
      "histStudy": {
        "reasoningType": "时空+事件双维推理",
        "thinkingSteps": {
          "step1Clues": "第一步，圈出“1908年”“清政府”和《钦定宪法大纲》，锁定清末预备立宪。再辨认两类条款的主体：前者是掌握统治大权的君主，后者是在法律范围内享有若干自由的臣民。“既……又……”提示要比较同一文件的两面。",
          "step2Era": "第二步，把大纲放回清末统治危机加深、立宪呼声上升的背景中。清廷试图以宪法形式回应改革要求，却不愿放弃君主掌握的核心权力，因此出现了臣民权利开始得到制度表达，而国家最高权力归属并未根本改变的局面。",
          "step3Options": "第三步，A项把臣民自由条款与君主大权条款放在一起，准确概括了引入近代权利规范与维持旧有权力结构之间的张力。B项把预备立宪误读为议会主权已经确立，与君主仍掌握统治大权的规定相反。C项把辛亥革命后建立的共和政体提前到1908年，属于时序错位。D项混淆了制度矛盾的层次：材料讨论的是君权和臣民权利，不是中央与地方之间的行政权限划分。"
        },
        "timeline": [
          {
            "year": "1905年",
            "event": "清廷派遣载泽等五大臣出洋考察政治",
            "significance": "为清廷选择立宪方案提供参照，也表明此时的政治改革仍由清廷自上而下主导。"
          },
          {
            "year": "1908年",
            "event": "清政府颁布《钦定宪法大纲》",
            "significance": "在同一文件中列出君主大权和臣民权利义务，为理解预备立宪的双重取向提供直接依据。"
          },
          {
            "year": "1911年",
            "event": "清政府成立责任内阁，皇族成员占据多数席位",
            "significance": "内阁形式的更新没有消除皇族对核心权力的控制，加深了部分立宪派对清廷的失望。"
          },
          {
            "year": "1912年",
            "event": "中华民国成立，随后颁布《中华民国临时约法》",
            "significance": "《临时约法》规定中华民国主权属于国民全体，与1908年君主拥有统治大权的规定形成鲜明对照。"
          }
        ],
        "coreOverview": {
          "background": "《辛丑条约》签订后，清廷面临沉重的财政压力和日益严重的统治危机。随着立宪思潮传播，部分官员和士绅要求借助宪法、议会推进政治改革。清廷转向预备立宪，既是对改革呼声的回应，也意在缓和统治危机、延续王朝统治。",
          "figures": "清廷是改革的主导者；载泽等出洋大臣参与考察外国政治制度；以张謇等人为代表的立宪派在朝廷之外推动立宪。",
          "measures": "清廷先派大臣出洋考察，继而宣布预备立宪，并于1908年公布《钦定宪法大纲》。大纲一方面规定君主在法律批准、官员任免等方面的权力，另一方面列出臣民在法律范围内享有的若干自由；列出权利条款不等于实行议会主权。",
          "impact": "预备立宪使宪法、议会和臣民权利进入清末制度实践与公共讨论，但未使议会取得国家最高权力。评价时既不能抹去这些制度变化，也不能把公布权利条款等同于权利已经得到充分保障，更不能据此认定君主统治已经结束。"
        },
        "textbookTrace": {
          "book": "统编版《选择性必修1·国家制度与社会治理》",
          "unit": "第一单元 政治制度",
          "lesson": "第4课 中国历代变法和改革",
          "subheading": "中国近代的改革探索",
          "approxPage": "约第24—25页（以统编版教材实际印次为准）",
          "quote": "教材要点转述（非逐字引文）：清末新政期间，清政府推进预备立宪；但随后成立的责任内阁中皇族成员占多数，未能满足立宪派的政治期待。题干所引条文出自1908年《钦定宪法大纲》。"
        },
        "stickyNotes": [
          {
            "title": "高频命题陷阱与答题模板",
            "content": "遇到同一制度文件中的两类条款，先辨明各自的权力或权利主体，再区分“写入条文”“实际落实”和“改变政体”三个层次。判断改革是否触及根本，不能只看有没有新制度名称，还要看国家最高权力由谁掌握。"
          }
        ],
        "hasRichData": true
      },
      "politicsStudy": null,
      "mathStudy": null,
      "diagramSvg": "",
      "imageUrl": "",
      "sourceFileName": "2025–2026新课标高考母题精编·考点消灯教研组",
      "reviewStatus": "approved"
    }
  },
  {
    "page": 11,
    "subjectKey": "hist",
    "pageTitle": "历史六维拆解 · 世界史材料大题史料迁移",
    "badge": "第11面 · 材料大题踩分实录",
    "item": {
      "qId": "qb_hist_fp_1e4fdf711becfff1_c34_i6",
      "stage": "senior",
      "subjectKey": "hist",
      "subjectLabel": "历史",
      "chapterTitle": "专题34 丰富多样的世界文化",
      "manualNodeId": "senior_hist_c34_i6",
      "manualNodeTitle": "【第4课欧洲文化的形成】知识2 中古西欧文化",
      "difficulty": "基础",
      "questionType": "解答",
      "stem": "材料：1231年，教皇格里高利九世向巴黎大学发布《科学之母》诏书。诏书规定：“我们准许你们就讲课和辩论的方式与时间……制定适当的规章。”若师生遭到严重侵害，提出申诉后仍未得到应有的补偿，师生可以暂停讲课。诏书同时规定，神学教师不得以哲学炫示才智；此前受到禁限的若干自然哲学著作，须经审查并删去被认定有错误的内容，方可使用。（据诏书节译、转述）\n设问：指出材料所处的历史时期与区域，结合所学说明教皇向巴黎大学颁布诏书的背景；概括诏书所体现的大学治理特点，并说明它对当地学术生活的影响。（10分）",
      "options": [],
      "answer": "【背景】13世纪的中古西欧，具体为法国巴黎（2分）。中古西欧城市复兴，城市中的教育需求增长（1分）；基督教会在教育和思想文化领域具有重要影响，教廷得以介入大学治理（1分）。\n【内容/特点】有限自治与教会约束并存。大学共同体可以就讲课和辩论制定规章，具有一定的教学自治权（1分）；师生在遭受严重侵害且申诉未获应有补偿时，可以停课维权（1分）；教廷通过规范神学教学和审查部分哲学著作，划定教学内容的边界（1分）。\n【影响】使师生的权益和教学秩序获得一定的制度保障（1分）；为讲课、辩论等学术活动的持续开展提供较稳定的条件（1分）；但学术探究仍受到宗教权威和教义的限制（1分）。",
      "analysis": "【思路判定：时空+事件双维推理】第一步·圈出“1231年”“巴黎”“教皇”，锁定13世纪法国及中古西欧的历史语境。分清发布诏书的教廷与获得权利的大学师生，再抓住“同时”这一转折信号：前文授权，后文划定教学边界。\n【时空与背景】中古西欧城市复兴，手工业和商业发展，城市社会对受教育人才的需求增加，为大学共同体的发展提供了社会条件。与此同时，基督教会在学校教育和思想文化领域仍有重要影响。理解教廷介入大学治理，既要看到教育需求增长，也要看到既有的权威结构。\n【人物/举措/影响】格里高利九世代表教廷颁布诏书；巴黎大学的教师和学生是相关权利的主体，神学教师也是诏书规范教学内容的对象。；诏书允许师生共同体就讲课、辩论等教学事务制定规章；在遭受严重侵害且申诉未获应有补偿时，准许师生暂停讲课。这些权利并非不受限制：诏书规范神学教师的授课方式，并要求部分自然哲学著作经过审查和删改，才能用于教学。；诏书使大学共同体管理教学事务和维护师生权益有了较明确的制度依据，为讲课与辩论的持续开展提供了条件。但哲学著作的使用仍须符合教廷划定的边界。由此可见，大学组织获得一定自治，并不等于教师在思想和课程内容上享有完全自由。\n【关联时间线】1215年 教皇使节罗贝尔·德·库尔松为巴黎大学制定章程 → 1231年 格里高利九世颁布《科学之母》诏书 → 1277年 巴黎主教坦皮耶谴责219条哲学命题 → 1517年 马丁·路德发表《九十五条论纲》\n【人教版教材溯源】统编版《选择性必修3 文化交流与传播》第4课 欧洲文化的形成（约第23—24页（以统编版教材为准））\n【思维排除】第三步·【材料拆解】“制定规章”指教学组织权，“暂停讲课”指有条件的维权手段，“经审查”说明学术活动存在边界。【教材迁移】用中古西欧城市复兴解释大学发展的社会条件，用基督教会的文化地位解释教廷为何能同时授权和设限。【标准踩分点】答出13世纪中古西欧及法国巴黎得2分，教育需求增长与教会的文化影响各1分；教学自治、停课维权、课程约束各1分；制度保障、学术活动的延续与思想限制各1分。只写“大学自治”，不能代替具体制度和影响。",
      "enStudy": null,
      "histStudy": {
        "reasoningType": "时空+事件双维推理",
        "thinkingSteps": {
          "step1Clues": "第一步·圈出“1231年”“巴黎”“教皇”，锁定13世纪法国及中古西欧的历史语境。分清发布诏书的教廷与获得权利的大学师生，再抓住“同时”这一转折信号：前文授权，后文划定教学边界。",
          "step2Era": "第二步·把大学治理放回中古西欧城市复兴的背景：教育需求增长，为师生共同体发展提供条件；教会在教育和思想文化领域仍有重要影响，因而大学争取到部分制度权利，并不意味着它已脱离教会约束。",
          "step3Options": "第三步·【材料拆解】“制定规章”指教学组织权，“暂停讲课”指有条件的维权手段，“经审查”说明学术活动存在边界。【教材迁移】用中古西欧城市复兴解释大学发展的社会条件，用基督教会的文化地位解释教廷为何能同时授权和设限。【标准踩分点】答出13世纪中古西欧及法国巴黎得2分，教育需求增长与教会的文化影响各1分；教学自治、停课维权、课程约束各1分；制度保障、学术活动的延续与思想限制各1分。只写“大学自治”，不能代替具体制度和影响。"
        },
        "timeline": [
          {
            "year": "1215年",
            "event": "教皇使节罗贝尔·德·库尔松为巴黎大学制定章程",
            "significance": "表明1231年以前，巴黎大学的教学与组织规则已受到教会权威的规范。"
          },
          {
            "year": "1231年",
            "event": "格里高利九世颁布《科学之母》诏书",
            "significance": "直接印证教廷既承认大学共同体的若干权利，又对教学内容设限。"
          },
          {
            "year": "1277年",
            "event": "巴黎主教坦皮耶谴责219条哲学命题",
            "significance": "说明13世纪后期教会仍能干预巴黎的学术讨论；这是后续例证，并非1231年诏书直接导致的结果。"
          },
          {
            "year": "1517年",
            "event": "马丁·路德发表《九十五条论纲》",
            "significance": "为辨别中古大学的有限自治与16世纪宗教改革提供时间标尺，不能以宗教改革的背景解释1231年的诏书。"
          }
        ],
        "coreOverview": {
          "background": "中古西欧城市复兴，手工业和商业发展，城市社会对受教育人才的需求增加，为大学共同体的发展提供了社会条件。与此同时，基督教会在学校教育和思想文化领域仍有重要影响。理解教廷介入大学治理，既要看到教育需求增长，也要看到既有的权威结构。",
          "figures": "格里高利九世代表教廷颁布诏书；巴黎大学的教师和学生是相关权利的主体，神学教师也是诏书规范教学内容的对象。",
          "measures": "诏书允许师生共同体就讲课、辩论等教学事务制定规章；在遭受严重侵害且申诉未获应有补偿时，准许师生暂停讲课。这些权利并非不受限制：诏书规范神学教师的授课方式，并要求部分自然哲学著作经过审查和删改，才能用于教学。",
          "impact": "诏书使大学共同体管理教学事务和维护师生权益有了较明确的制度依据，为讲课与辩论的持续开展提供了条件。但哲学著作的使用仍须符合教廷划定的边界。由此可见，大学组织获得一定自治，并不等于教师在思想和课程内容上享有完全自由。"
        },
        "textbookTrace": {
          "book": "统编版《选择性必修3 文化交流与传播》",
          "unit": "第二单元 丰富多样的世界文化",
          "lesson": "第4课 欧洲文化的形成",
          "subheading": "中古西欧文化",
          "approxPage": "约第23—24页（以统编版教材为准）",
          "quote": "中古西欧文化的突出特征是基督教信仰无处不在。基督教会控制着西欧社会的精神生活；宗教伦理和教化功能渗透到人们的思想意识和日常行为中。"
        },
        "stickyNotes": [
          {
            "title": "高频命题陷阱与答题模板",
            "content": "不要把“自治”等同于“摆脱教会”，也不要用“教会控制文化”抹去材料显示的大学权利。先用年代和地名定位，再按“谁授权—授权做什么—限制什么”概括制度，最后分别评价组织保障与思想限制。"
          }
        ],
        "hasRichData": true
      },
      "politicsStudy": null,
      "mathStudy": null,
      "diagramSvg": "",
      "imageUrl": "",
      "sourceFileName": "2025–2026新课标高考母题精编·考点消灯教研组",
      "reviewStatus": "approved"
    }
  },
  {
    "page": 12,
    "subjectKey": "geo",
    "pageTitle": "地理多维推演 · 沿海生态与自然地理大题",
    "badge": "第12面 · 自然地理因果链",
    "item": {
      "qId": "qb_geo_fp_8ca682063e004a7e_c25_i17",
      "stage": "senior",
      "subjectKey": "geo",
      "subjectLabel": "地理",
      "chapterTitle": "专题25 资源安全与国家安全",
      "manualNodeId": "senior_geo_c25_i17",
      "manualNodeTitle": "【第四节海洋空间资源开发与国家安全】知识2 对国家资源安全的影响",
      "difficulty": "基础",
      "questionType": "解答",
      "stem": "福建东部某半封闭岩岸海湾（26°36′—26°44′N，119°42′—119°54′E）属亚热带季风气候，湾口通向外海，夏秋季易受台风影响。当地拟在湾内或湾口择一布设同等规模的海水鱼类养殖网箱。模拟调查数据如下：\n指标｜湾内候选区｜湾口候选区\n平均水深（米）｜12｜28\n平均水体交换时间（天）｜18｜5\n台风影响期间最大有效波高（米）｜2.0｜5.0\n注：水体交换时间越短，海水更新越快。现有普通网箱允许的最大有效波高为3.0米。\n（1）分别指出两个候选区发展网箱养殖的一项主要限制，并说明依据。（4分）\n（2）说明合理利用海湾空间发展网箱养殖对我国水产品供给安全的作用，并提出两项有助于稳定供给的措施。（6分）",
      "options": [],
      "answer": "（1）湾内：水体交换时间长（18天），海水更新慢（1分），养殖排泄物和残饵易积累，水质维护压力较大（1分）。湾口：台风影响期间最大有效波高达5.0米，超过普通网箱3.0米的耐受上限（1分），网箱易受损，鱼类可能逃逸，造成减产（1分）。\n（2）作用：利用海域空间拓展养殖空间，增加国内水产品供给（1分）；增加水产品供应来源，有助于分散部分产区减产带来的全国性供给风险（1分）。措施：若在湾内养殖，依据海域环境承载力控制养殖密度和投饵量，避免水质恶化影响持续生产（2分）；若在湾口养殖，改用抗浪能力满足当地设计海况要求的网箱，降低台风造成的设施损毁和减产风险（2分）。其他针对材料所示风险且合理可行的措施可酌情给分。",
      "analysis": "【区域定位与空间尺度】经纬度将案例定位在福建东部沿海，材料进一步将比较范围缩小到同一半封闭岩岸海湾的湾内与湾口。第一问在湾内局地尺度比较海水更新条件和设施受浪风险，第二问要把海湾的养殖产出放到全国水产品供给体系中理解。单个海湾只能提供增量，其意义在于与其他产区共同构成较多元的国内生产来源，而不是单独保障全国供应。\n\n【图文信息解码（审题破局点）】先比较同一指标，再把指标与生产要求对接。湾内平均水体交换时间为18天，长于湾口的5天，说明湾内养殖产生的物质相对不易扩散和输出。湾口台风期间最大有效波高5.0米，超过普通网箱3.0米的允许上限，这是判定现有设施不适用的直接依据。水深数据用于交代两处海域的环境差异，但材料未给出网箱对水深的要求，不能仅凭12米或28米断定能否养殖。最大波高也不代表全年常态。\n\n【地理过程与因果链推演（综合思维）】湾内水体更新较慢→残饵和养殖排泄物不易被稀释和输出→若养殖密度或投饵量超过环境承载能力，水质恶化风险上升→影响鱼类生长和持续产出。湾口水体更新较快，但台风期间波浪超过普通网箱耐受上限→网箱或系泊设施可能受损→养殖鱼类逃逸或损失→阶段性供给下降。因此，两处候选区的主要限制分别指向生态承载力和工程抗灾能力，不能仅凭交换快慢判断哪处更适合养殖。落实环境容量约束和设施标准后，海域空间才能转化为可持续的水产品生产空间；局地产出纳入全国供给体系，在不同产区风险不完全同步时，有助于缓冲部分产区减产的影响。\n\n【评分细则拆解与踩点诊断】第（1）问按候选区各给2分。湾内指出交换时间较长、更新慢得1分，把该特征落实到残饵、排泄物积累或水质维护压力得1分；只抄“18天”而不说明含义，不得该项判断分。湾口指出5.0米超过3.0米上限得1分，说明网箱受损、鱼类逃逸或减产中的合理后果得1分；只写“易受台风影响”未体现波高与设施阈值的比较。第（2）问中，拓展养殖空间并增加国内供给得1分，增加来源并分散局部减产风险得1分，两点分别对应供给数量与稳定性。两项措施各2分：措施可操作且适用于相应风险得1分，说明其如何减轻水质或灾害风险、维持产出再得1分。两处措施是按不同选址分别提出的备选方案，不要求同时开发两处海域。只写“保护环境”“加强管理”等口号，不给措施分。\n\n【人教版高中地理教材溯源】主考人教版高中地理·选择性必修3《资源、环境与国家安全》第二章第四节“海洋空间资源开发与国家安全”。教材主干原理是：海洋空间不仅可承载生产活动，合理开发还可拓展资源获取途径、提升国内资源保障能力。本题以网箱养殖把原理具体化，并联系必修第二册第三章第一节“农业区位因素及其变化”：自然条件构成空间利用的约束，技术进步可以改变某些区位限制，但不能代替对环境承载力的管理。\n\n【高考名师延展与思维升华】遇到“海洋空间开发如何保障资源安全”，可按“开发哪类空间—增加何种产品—如何改善供给—靠什么维持产出”组织答案。读数值时，先分清是候选区之间的相对比较，还是监测值和设施阈值之间的判定；写措施时，逐一回扣风险，如“海水更新慢—控制养殖负荷”“波高超限—提高设施抗浪标准”。常见失误是只谈养殖增收、不谈产品供给，或把某片海域的增产直接写成全国供应无忧。体现人地协调观的关键不是笼统反对开发，而是说明在什么约束下可以持续开发。\n\n【相关知识点】①海水运动与海洋生产：波浪条件影响养殖设施选型，水体交换影响养殖区水质。②农业区位与技术：普通网箱受浪况制约，抗浪技术可以拓展可利用海域。③资源供给安全：产区和来源适度多元化，有助于降低供给对单一产区的依赖。",
      "enStudy": null,
      "histStudy": null,
      "politicsStudy": null,
      "mathStudy": null,
      "diagramSvg": "",
      "imageUrl": "",
      "sourceFileName": "2025–2026新课标高考母题精编·考点消灯教研组",
      "reviewStatus": "approved"
    }
  },
  {
    "page": 13,
    "subjectKey": "geo",
    "pageTitle": "地理多维推演 · 城镇扩张与人文地理区位",
    "badge": "第13面 · 人文地理踩分术语",
    "item": {
      "qId": "qb_geo_fp_cbef8df56390f437_c11_i10",
      "stage": "senior",
      "subjectKey": "geo",
      "subjectLabel": "地理",
      "chapterTitle": "专题11 乡村和城镇",
      "manualNodeId": "senior_geo_c11_i10",
      "manualNodeTitle": "【第二节城镇化】知识3 城镇化过程中出现的问题",
      "difficulty": "基础",
      "questionType": "解答",
      "stem": "赣中某河谷城镇（模拟，27°05′—27°12′N、115°00′—115°09′E）近年向东扩张。东部新区位于河流西岸低平地带，西部老城位于较高阶地。两区雨水经各自管网自流排入河道，出水口均设有防倒灌闸门。某次暴雨期间，两区降雨量相近，河道最高水位为56.6米。\n指标｜西部老城｜东部新区\n代表性地面高程（米）｜60.0｜57.5\n硬化地面占比（%）｜55｜80\n出水口底高程（米）｜58.0｜55.0\n新区排水管径较大，却出现多处积水，老城未出现明显积水。\n（1）指出新区出现的城镇化问题，并说明地面硬化对此问题的影响。（4分）\n（2）结合出水口高程和河道水位，解释新区管径较大却出现多处积水的原因。（4分）",
      "options": [],
      "answer": "（1）新区出现城市内涝（2分）。地面硬化比例较高，雨水下渗减少（1分），地表径流增多、汇流加快，短时间内排水负担加重（1分）。\n（2）暴雨期间河道最高水位为56.6米，高于新区出水口底高程55.0米（1分）；相比之下，该水位低于老城出水口底高程58.0米，老城出水口未受同样的淹没影响（1分）。新区出水口受河水顶托，自流排水受限，闸门关闭防倒灌时，雨水外排进一步受限或中断（1分）。较大管径能提高管道输水能力，却不能消除出口受限；雨水集中汇入而不能及时排出，遂在低平地段积聚（1分）。",
      "analysis": "【区域定位与空间尺度】经纬度将模拟城镇定位在我国南方赣中地区，河谷背景提示建设用地在不同高程地带展开。解题不必辨认具体县市，而要把尺度从赣中缩小到城镇内部，再缩小到两个雨水管网的出水口。老城建在较高阶地，新区扩展至临河低平地带，同一次暴雨下，两区既有地表产流条件的差异，也有管网出口受河道水位影响程度的差异。\n\n【图文信息解码（审题破局点）】“两区降雨量相近”提示不能把明显的积水差异简单归因于新区降雨量更大。80%和55%用于比较地面硬化程度；56.6米应分别与55.0米、58.0米比较，以判断河水是否淹及出水口。新区代表性地面高程57.5米高于河道最高水位，这进一步提醒考生：河水不必漫上街面，也可能通过限制雨水外排诱发内涝。相应地，56.6减55.0所得的1.6米是河面高出新区出口底的高度差，并非街面积水深度。\n\n【地理过程与因果链推演（综合思维）】城镇建设向低平地带扩张，硬化地面占比升高，导致雨水下渗减少，更多降水转化为地表径流，并较快汇入低处和雨水管网。这是产流、汇流环节的变化。同期河水上涨，水位淹及新区出水口，削弱雨水自流外排条件；闸门关闭时，侵入管网的河水被挡住，但新区雨水的自流出口也被切断。这是排水环节的变化。管径增大改善的是管道输水条件，并不保证雨水能从末端排入河道。当产流和汇流造成的来水超过实际外排能力，积水便可能从低处向周边扩展。老城出水口底高于该次河道最高水位，未出现同样的出口淹没情形，构成验证排水差异的空间对照。\n\n【评分细则拆解与踩点诊断】第（1）问共4分。准确写出“城市内涝”或“城镇雨涝积水”得2分；仅写“环境恶化”等宽泛概念不得此分。说明硬化使雨水下渗减少得1分；说明地表径流增多或汇流加快、加重排水负担得1分。只抄“新区硬化地面占比80%”而不解释，不得过程分。第（2）问共4分。比较56.6米与55.0米，指出新区出口底低于河道最高水位，得1分；比较56.6米与58.0米，指出老城出口底高于河道最高水位，得1分；说明河水顶托或防倒灌闸门关闭会限制自流外排，得1分；说明管径较大不能消除出口约束，来水不能及时外排而形成积水，得1分。仅重复“新区地势低”不替代水位与出口高程的比较；直接断言“河水倒灌入街”也不能替代对外排受阻的解释。\n\n【人教版高中地理教材溯源】直接对应人教版高中地理·必修第二册第二章《乡村和城镇》第二节《城镇化》，考查城镇化过程中出现的环境问题及其形成机制。过程原理关联必修第一册第三章《地球上的水》第一节《水循环》：地表性质变化能够改变下渗与地表径流过程，人类活动也能通过建设管网和闸门改变水的汇集与排泄路径。本题不是孤立默写问题清单，而是调用水循环原理解释城镇内部的积水差异。\n\n【高考名师延展与思维升华】反常现象归因题可用“写出常规预期→找出对照条件→识别限制环节→解释结果”作答。本题的常规预期是管径越大，输水能力通常越强；真正的约束却在出口，不能把管道设计能力直接当成暴雨时的实际外排能力。遇到工程区位权衡类变式，可按“工程改善哪个环节—哪些约束仍存在—措施是否与约束匹配”组织答案。例如，源头增加透水空间侧重减小来水压力，末端改善排水条件侧重缓解出流受限，二者作用不能混写。考场尤其要避免把“河道水位高于出口底”误读为“河道水位高于街面”。\n\n【相关知识点】①水循环的人类影响：不透水面增加会改变下渗与地表径流的分配。②城镇空间扩展：新区进入低平河谷后，对河道高水位和排水边界更敏感。③洪涝灾害防治：辨别城市内涝与河水漫溢，才能针对产流、汇流和外排环节选择相应措施。",
      "enStudy": null,
      "histStudy": null,
      "politicsStudy": null,
      "mathStudy": null,
      "diagramSvg": "",
      "imageUrl": "",
      "sourceFileName": "2025–2026新课标高考母题精编·考点消灯教研组",
      "reviewStatus": "approved"
    }
  },
  {
    "page": 14,
    "subjectKey": "politics",
    "pageTitle": "政治五维溯源 · 2025时政哲学选择题拆解",
    "badge": "第14面 · 关键词映射教材原理",
    "item": {
      "qId": "qb_politics_fp_e8f45c562ac37f8e_c10_i4",
      "stage": "senior",
      "subjectKey": "politics",
      "subjectLabel": "政治",
      "chapterTitle": "专题10 探索世界与把握规律",
      "manualNodeId": "senior_politics_c10_i4",
      "manualNodeTitle": "【第一课时代精神的精华】知识4 唯物主义和唯心主义",
      "difficulty": "基础",
      "questionType": "选择",
      "stem": "2025年中央一号文件提出发展智慧农业。某地推广水肥一体化设备时，发现不同地块的土壤保水能力差异明显，于是把“一套方案覆盖全村”改为“分地块设定灌溉参数”。从唯物主义和唯心主义的对立看，下列判断正确的是（　　）\n①地块条件是调整灌溉方案的客观依据\n②灌溉参数由人设定，说明人的观念决定地块条件\n③依据地块差异调整方案，体现了物质决定意识\n④方案调整体现了客观唯心主义，因为土壤条件不受人的意愿支配",
      "options": [
        "A. ①②",
        "B. ①③",
        "C. ②④",
        "D. ③④"
      ],
      "answer": "B",
      "analysis": "【设问与材料破题】必修4《哲学与文化》 · 体现类 · 核心行为主体：负责推广智慧灌溉设备的地方实践主体；先定位需要解释的变化：灌溉方案由全村统一转为分地块设置。再追问变化从何而来：不同地块的保水能力存在客观差异，推广主体发现差异后才修改方案。判断的关键是辨明究竟是地块条件影响人的方案，还是人的观念决定地块条件。\n【统编版教材精准溯源】统编版高中思想政治·必修4《哲学与文化》 · 第一单元 探索世界与把握规律 · 第一课 时代精神的精华 · 第二框 哲学的基本问题（统编版教材第8-10页）：哲学的基本问题是思维和存在的关系问题。对思维和存在何者是本原的不同回答，是划分唯物主义和唯心主义的唯一标准。唯物主义认为物质是本原，意识是派生的，物质决定意识；唯心主义把意识视为本原。主观唯心主义把人的主观精神当作世界的本原，客观唯心主义把脱离人的客观精神看作世界的主宰和本原。\n【逐肢/逐项推导】题肢①[正确入选]：土壤保水能力的差异并不是为了配合方案而产生的，而是推广主体修改方案时需要面对的客观事实。材料中的决策顺序是先发现地块差异，再据此设定不同参数，因此地块条件是方案调整的客观依据。；题肢②[因果倒置]：灌溉参数确实是人设定的，但这只表明人能够根据认识作出决策，不能推出地块条件由观念决定。材料写的是人按照土壤保水能力修改设定，而不是土壤保水能力随着人的设定自动改变。；题肢③[正确入选]：把材料转化为哲学概念：地块条件属于客观存在，人对地块差异的认识以及由此形成的调整思路属于意识。客观条件通过人的调查和认识影响决策，体现了物质决定意识，而不是否认人在制定方案时能够主动思考。；题肢④[偷换概念]：不受人的意愿支配，说的是土壤条件的客观性。客观唯心主义的判据不是强调某种条件具有客观性，而是把脱离人的某种客观精神视为世界的本原。土壤条件是物质条件，不能因为名称都带有“客观”二字就把二者等同起来。\n【答题思路模板与时政热点升华】遇到智慧农业、城市更新等2025—2026年治理与发展情境，先找方案针对什么实际问题，再找方案依据什么事实调整，最后把事实对应为客观存在、把调整思路对应为意识。若材料还写到方案实施后改变了现实，要区分两个方向：前者是客观条件影响决策，后者是人在意识指导下通过实践改造客观世界。\n【易混易错与关联考点】客观存在 vs 客观唯心主义所说的客观精神：土壤保水能力是可通过实践观测和检验的物质条件；客观唯心主义则把脱离人的客观精神当作世界本原。判断时不能只看“客观”二字，而要看被当成本原的是物质还是精神。；物质决定意识 vs 意识对物质具有能动作用：解释方案为何这样制定，要看客观条件怎样影响人的认识；解释方案怎样改变现实，要看人如何在意识指导下开展实践。肯定意识的能动作用，不等于承认观念可以直接决定客观条件。；思维和存在何者是本原 vs 思维和存在有没有同一性：前者问世界的本原是物质还是意识，是划分唯物主义和唯心主义的唯一标准；后者问思维能否正确认识存在。不能仅凭人能认识地块差异，就判断某种观点属于唯物主义。\n【相关需背诵知识总结】必背核心原理1 · 唯物主义与唯心主义的划分标准：对思维和存在何者是本原的不同回答，是划分唯物主义和唯心主义的唯一标准。唯物主义认为物质是本原，意识是派生的，物质决定意识；唯心主义认为意识是本原，物质依赖于意识。；必背核心原理2 · 两种唯心主义的区别：主观唯心主义把人的感觉、经验、观念等主观精神当作世界的本原；客观唯心主义把脱离人的客观精神看作世界的主宰和本原。区分二者要看被当成本原的是哪一类精神，而不是看行文中是否出现“客观”一词。",
      "enStudy": null,
      "histStudy": null,
      "politicsStudy": {
        "problemBreaking": {
          "module": "必修4《哲学与文化》",
          "questionCategory": "体现类",
          "coreSubject": "负责推广智慧灌溉设备的地方实践主体",
          "materialClues": "先定位需要解释的变化：灌溉方案由全村统一转为分地块设置。再追问变化从何而来：不同地块的保水能力存在客观差异，推广主体发现差异后才修改方案。判断的关键是辨明究竟是地块条件影响人的方案，还是人的观念决定地块条件。"
        },
        "textbookTrace": {
          "book": "统编版高中思想政治·必修4《哲学与文化》",
          "unit": "第一单元 探索世界与把握规律",
          "lesson": "第一课 时代精神的精华",
          "frame": "第二框 哲学的基本问题",
          "approxPage": "统编版教材第8-10页",
          "corePrinciples": "哲学的基本问题是思维和存在的关系问题。对思维和存在何者是本原的不同回答，是划分唯物主义和唯心主义的唯一标准。唯物主义认为物质是本原，意识是派生的，物质决定意识；唯心主义把意识视为本原。主观唯心主义把人的主观精神当作世界的本原，客观唯心主义把脱离人的客观精神看作世界的主宰和本原。"
        },
        "deepDerivation": {
          "isSubjective": false,
          "optionAnalysis": [
            {
              "label": "题肢①",
              "status": "correct",
              "trapType": "正确入选",
              "analysis": "土壤保水能力的差异并不是为了配合方案而产生的，而是推广主体修改方案时需要面对的客观事实。材料中的决策顺序是先发现地块差异，再据此设定不同参数，因此地块条件是方案调整的客观依据。"
            },
            {
              "label": "题肢②",
              "status": "wrong",
              "trapType": "因果倒置",
              "analysis": "灌溉参数确实是人设定的，但这只表明人能够根据认识作出决策，不能推出地块条件由观念决定。材料写的是人按照土壤保水能力修改设定，而不是土壤保水能力随着人的设定自动改变。"
            },
            {
              "label": "题肢③",
              "status": "correct",
              "trapType": "正确入选",
              "analysis": "把材料转化为哲学概念：地块条件属于客观存在，人对地块差异的认识以及由此形成的调整思路属于意识。客观条件通过人的调查和认识影响决策，体现了物质决定意识，而不是否认人在制定方案时能够主动思考。"
            },
            {
              "label": "题肢④",
              "status": "wrong",
              "trapType": "偷换概念",
              "analysis": "不受人的意愿支配，说的是土壤条件的客观性。客观唯心主义的判据不是强调某种条件具有客观性，而是把脱离人的某种客观精神视为世界的本原。土壤条件是物质条件，不能因为名称都带有“客观”二字就把二者等同起来。"
            }
          ],
          "scoringPoints": [],
          "templateAndHotspot": "遇到智慧农业、城市更新等2025—2026年治理与发展情境，先找方案针对什么实际问题，再找方案依据什么事实调整，最后把事实对应为客观存在、把调整思路对应为意识。若材料还写到方案实施后改变了现实，要区分两个方向：前者是客观条件影响决策，后者是人在意识指导下通过实践改造客观世界。"
        },
        "confusableAndRelated": [
          {
            "title": "客观存在 vs 客观唯心主义所说的客观精神",
            "distinction": "土壤保水能力是可通过实践观测和检验的物质条件；客观唯心主义则把脱离人的客观精神当作世界本原。判断时不能只看“客观”二字，而要看被当成本原的是物质还是精神。"
          },
          {
            "title": "物质决定意识 vs 意识对物质具有能动作用",
            "distinction": "解释方案为何这样制定，要看客观条件怎样影响人的认识；解释方案怎样改变现实，要看人如何在意识指导下开展实践。肯定意识的能动作用，不等于承认观念可以直接决定客观条件。"
          },
          {
            "title": "思维和存在何者是本原 vs 思维和存在有没有同一性",
            "distinction": "前者问世界的本原是物质还是意识，是划分唯物主义和唯心主义的唯一标准；后者问思维能否正确认识存在。不能仅凭人能认识地块差异，就判断某种观点属于唯物主义。"
          }
        ],
        "recitationSummary": [
          {
            "title": "必背核心原理1 · 唯物主义与唯心主义的划分标准",
            "content": "对思维和存在何者是本原的不同回答，是划分唯物主义和唯心主义的唯一标准。唯物主义认为物质是本原，意识是派生的，物质决定意识；唯心主义认为意识是本原，物质依赖于意识。"
          },
          {
            "title": "必背核心原理2 · 两种唯心主义的区别",
            "content": "主观唯心主义把人的感觉、经验、观念等主观精神当作世界的本原；客观唯心主义把脱离人的客观精神看作世界的主宰和本原。区分二者要看被当成本原的是哪一类精神，而不是看行文中是否出现“客观”一词。"
          }
        ],
        "hasRichData": true
      },
      "mathStudy": null,
      "diagramSvg": "",
      "imageUrl": "",
      "sourceFileName": "2025–2026新课标高考母题精编·考点消灯教研组",
      "reviewStatus": "approved"
    }
  },
  {
    "page": 15,
    "subjectKey": "politics",
    "pageTitle": "政治五维溯源 · 基层治理法治主观大题",
    "badge": "第15面 · 高考阅卷标准模板",
    "item": {
      "qId": "qb_politics_fp_3b2762de8da28d06_c10_i2",
      "stage": "senior",
      "subjectKey": "politics",
      "subjectLabel": "政治",
      "chapterTitle": "专题10 探索世界与把握规律",
      "manualNodeId": "senior_politics_c10_i2",
      "manualNodeTitle": "【第一课时代精神的精华】知识2 哲学的含义",
      "difficulty": "基础",
      "questionType": "解答",
      "stem": "2025年，群众参与基层纠纷化解的“六尺巷”工作法受到关注。某校思政课以社区楼道堆物纠纷为例开展模拟议事：面对同一处堆物，有同学只考虑自家取用方便，主张维持原状；有同学把住户需求、邻里通行与消防安全联系起来考虑，主张先听取各方意见，再协商规范存放。教师引导学生比较多类治理案例，进一步思考应当怎样看待事物之间的联系，以及这种看法怎样影响人们处理问题。有同学据此认为：“只要能指导行动，就是哲学；而且总是先有具体做法，才会形成看问题的根本观点。”结合材料，运用《哲学与文化》中哲学的含义相关知识，对该同学的观点加以辨析，并说明不同看法为何会导向不同做法。（8分）",
      "options": [],
      "answer": "①“只要能指导行动，就是哲学”的说法错误。楼道物品如何存放属于具体治理问题，相关做法能够指导行动，但并不是哲学。哲学是关于世界观的学问，是系统化理论化的世界观。（3分）\n②教师引导学生从多类治理案例出发，由处理具体问题上升到思考如何看待事物之间的联系，体现了由具体问题走向一般性思考。这种思考不能等同于已经形成系统化理论化的世界观。（2分）\n③“总是先有具体做法，才会形成根本观点”不能说明世界观与方法论的关系。世界观决定方法论，方法论体现世界观。把自家便利孤立出来考虑，容易主张维持原状；把住户需求、邻里通行和消防安全联系起来看，就会寻求听取意见、协商规范的处理办法。（3分）",
      "analysis": "【设问与材料破题】必修4《哲学与文化》 · 评析类（兼考因果推导） · 核心行为主体：参与模拟议事的学生与引导研讨的教师；抓住“怎么存放—怎么看待联系—怎样处理问题”三层信息：先区分具体做法与哲学，再辨认由具体案例走向一般性思考的过程，最后对照两种看法与相应主张，说明世界观与方法论的关系。\n【统编版教材精准溯源】统编版高中思想政治·必修4《哲学与文化》 · 第一单元 探索世界与把握规律 · 第一课 时代精神的精华 · 第二框 哲学的基本问题之前第一框中的“哲学是系统化理论化的世界观”（统编版教材第5-7页）：世界观是人们对整个世界的总的看法和根本观点。哲学是关于世界观的学问，是系统化理论化的世界观。用世界观作指导去认识世界和改造世界，就成了方法论。世界观决定方法论，方法论体现世界观，哲学是世界观和方法论的统一。\n【采分点分点作答】采分点一·辨清哲学的理论层次（3分）：能否指导行动不是判定某种认识是不是哲学的标准。哲学是关于世界观的学问，是系统化理论化的世界观。；结合材料：协商怎样摆放楼道物品，直接解决的是一个社区治理问题。具体治理规则可以指导实际行动，却不因此成为对整个世界的总的看法和根本观点，更不能等同于系统化理论化的世界观。\n采分点二·辨认从个别情境走向一般反思的过程（2分）：哲学所研究的是关于整个世界的根本性问题。对具体问题开展一般性反思，可以成为进入哲学思考的起点，但不能省去系统化理论化这一环节。；结合材料：课堂研讨没有停留在某处堆物应不应该挪走，而是通过比较多类案例，把问题提升为应怎样看待事物之间的联系。作答既要指出思考层次的提升，也不能把课堂上的一次反思直接认定为完整的哲学理论。\n采分点三·解释根本看法如何影响处理方式（3分）：世界观决定方法论，方法论体现世界观。这里的决定关系是指根本看法对认识和改造世界的方法具有指导作用，不能用某次活动中想法与做法出现的先后顺序来替代。；结合材料：只着眼于自家便利，就容易把维持原状作为解决办法；把个人需求同公共通行、消防安全联系起来看，就会把听取意见和协商规范纳入处理过程。前者只考虑单方面需求，后者兼顾多方诉求，处理方式的不同体现了看问题的方式不同。\n【答题思路模板与时政热点升华】同类题可按“判观点—划边界—写传导”作答：先判断说法是否成立，再区分具体办法、根本观点与哲学理论，最后用“怎么看—考虑什么—怎么做”串联材料。遇到2025—2026年基层治理、社区议事等素材，不必引申治理成效，应写清认识如何指导行动。\n【易混易错与关联考点】世界观 vs 哲学：世界观是对整个世界的总的看法和根本观点，可以是自发形成的、零散的。哲学是系统化理论化的世界观。不能因为人人都有世界观，就认定人人都掌握了哲学。；方法论 vs 具体操作办法：方法论是人们认识世界和改造世界的根本方法；具体办法针对特定任务。听取居民意见是具体做法，可以体现从事物联系出发处理问题的方法，但不能把二者直接画等号。；世界观决定方法论 vs 看法和做法形成的时间顺序：世界观决定方法论讲的是根本观点对根本方法的指导作用，不是说人总要先明确表达观点才会行动。实践中可以从做法反思观点，方法论也可以反过来印证所体现的世界观。\n【相关需背诵知识总结】必背核心原理1 · 哲学与世界观：世界观是人们对整个世界的总的看法和根本观点。哲学是关于世界观的学问，是系统化理论化的世界观。辨析时既要抓住认识的根本性，又要抓住哲学的系统化理论化。；必背核心原理2 · 世界观与方法论：世界观决定方法论，方法论体现世界观，哲学是世界观和方法论的统一。材料要求解释不同做法时，要先提炼主体看问题的方式，再指出这种看法如何影响对具体问题的处理。",
      "enStudy": null,
      "histStudy": null,
      "politicsStudy": {
        "problemBreaking": {
          "module": "必修4《哲学与文化》",
          "questionCategory": "评析类（兼考因果推导）",
          "coreSubject": "参与模拟议事的学生与引导研讨的教师",
          "materialClues": "抓住“怎么存放—怎么看待联系—怎样处理问题”三层信息：先区分具体做法与哲学，再辨认由具体案例走向一般性思考的过程，最后对照两种看法与相应主张，说明世界观与方法论的关系。"
        },
        "textbookTrace": {
          "book": "统编版高中思想政治·必修4《哲学与文化》",
          "unit": "第一单元 探索世界与把握规律",
          "lesson": "第一课 时代精神的精华",
          "frame": "第二框 哲学的基本问题之前第一框中的“哲学是系统化理论化的世界观”",
          "approxPage": "统编版教材第5-7页",
          "corePrinciples": "世界观是人们对整个世界的总的看法和根本观点。哲学是关于世界观的学问，是系统化理论化的世界观。用世界观作指导去认识世界和改造世界，就成了方法论。世界观决定方法论，方法论体现世界观，哲学是世界观和方法论的统一。"
        },
        "deepDerivation": {
          "isSubjective": true,
          "optionAnalysis": [],
          "scoringPoints": [
            {
              "pointTitle": "采分点一·辨清哲学的理论层次（3分）",
              "principle": "能否指导行动不是判定某种认识是不是哲学的标准。哲学是关于世界观的学问，是系统化理论化的世界观。",
              "materialAnalysis": "协商怎样摆放楼道物品，直接解决的是一个社区治理问题。具体治理规则可以指导实际行动，却不因此成为对整个世界的总的看法和根本观点，更不能等同于系统化理论化的世界观。"
            },
            {
              "pointTitle": "采分点二·辨认从个别情境走向一般反思的过程（2分）",
              "principle": "哲学所研究的是关于整个世界的根本性问题。对具体问题开展一般性反思，可以成为进入哲学思考的起点，但不能省去系统化理论化这一环节。",
              "materialAnalysis": "课堂研讨没有停留在某处堆物应不应该挪走，而是通过比较多类案例，把问题提升为应怎样看待事物之间的联系。作答既要指出思考层次的提升，也不能把课堂上的一次反思直接认定为完整的哲学理论。"
            },
            {
              "pointTitle": "采分点三·解释根本看法如何影响处理方式（3分）",
              "principle": "世界观决定方法论，方法论体现世界观。这里的决定关系是指根本看法对认识和改造世界的方法具有指导作用，不能用某次活动中想法与做法出现的先后顺序来替代。",
              "materialAnalysis": "只着眼于自家便利，就容易把维持原状作为解决办法；把个人需求同公共通行、消防安全联系起来看，就会把听取意见和协商规范纳入处理过程。前者只考虑单方面需求，后者兼顾多方诉求，处理方式的不同体现了看问题的方式不同。"
            }
          ],
          "templateAndHotspot": "同类题可按“判观点—划边界—写传导”作答：先判断说法是否成立，再区分具体办法、根本观点与哲学理论，最后用“怎么看—考虑什么—怎么做”串联材料。遇到2025—2026年基层治理、社区议事等素材，不必引申治理成效，应写清认识如何指导行动。"
        },
        "confusableAndRelated": [
          {
            "title": "世界观 vs 哲学",
            "distinction": "世界观是对整个世界的总的看法和根本观点，可以是自发形成的、零散的。哲学是系统化理论化的世界观。不能因为人人都有世界观，就认定人人都掌握了哲学。"
          },
          {
            "title": "方法论 vs 具体操作办法",
            "distinction": "方法论是人们认识世界和改造世界的根本方法；具体办法针对特定任务。听取居民意见是具体做法，可以体现从事物联系出发处理问题的方法，但不能把二者直接画等号。"
          },
          {
            "title": "世界观决定方法论 vs 看法和做法形成的时间顺序",
            "distinction": "世界观决定方法论讲的是根本观点对根本方法的指导作用，不是说人总要先明确表达观点才会行动。实践中可以从做法反思观点，方法论也可以反过来印证所体现的世界观。"
          }
        ],
        "recitationSummary": [
          {
            "title": "必背核心原理1 · 哲学与世界观",
            "content": "世界观是人们对整个世界的总的看法和根本观点。哲学是关于世界观的学问，是系统化理论化的世界观。辨析时既要抓住认识的根本性，又要抓住哲学的系统化理论化。"
          },
          {
            "title": "必背核心原理2 · 世界观与方法论",
            "content": "世界观决定方法论，方法论体现世界观，哲学是世界观和方法论的统一。材料要求解释不同做法时，要先提炼主体看问题的方式，再指出这种看法如何影响对具体问题的处理。"
          }
        ],
        "hasRichData": true
      },
      "mathStudy": null,
      "diagramSvg": "",
      "imageUrl": "",
      "sourceFileName": "2025–2026新课标高考母题精编·考点消灯教研组",
      "reviewStatus": "approved"
    }
  },
  {
    "page": 16,
    "subjectKey": "cn",
    "pageTitle": "语文深度精讲 · 高考古诗词炼字与赏析双题",
    "badge": "第16面 · 阅卷踩分点规范框架",
    "item": {
      "qId": "qb_gpt_mwnic0wf_14_evgf",
      "stage": "senior",
      "subjectKey": "cn",
      "subjectLabel": "语文",
      "chapterTitle": "专题15 文学类文本阅读",
      "manualNodeId": "senior_cn_c15_i18",
      "manualNodeTitle": "考点7 探究小说、散文的艺术效果",
      "difficulty": "中等",
      "questionType": "解答",
      "stem": "阅读下面诗歌，回答后面问题。\n次韵钱逊叔泛舟虹桥①\n宋·吕本中\n半篙春涨绿平溪，二月江城草色齐。\n舟比蜉蝣千顷外，□同斥鷃一枝栖②。\n野桥柳线斜风软，曲槛花光夕照低。\n却讶探骊人不至③，清樽画航倩分题④。\n[注]①次韵：依次用所和诗中的韵作诗。②本句首字原缺。③探骊：这里指精通写诗作文。④分题：诗人聚会，分题目而赋诗。\n\n请赏析颈联“野桥柳线斜风软，曲槛花光夕照低”中“软”“低”二字的艺术效果。",
      "options": [],
      "answer": "“软”字形容斜风的温柔轻柔，营造出宁静和谐的氛围；“低”字描绘夕照的柔和低垂，增强了画面的层次感和诗意，使景象更生动。",
      "analysis": "本题考查学生鉴赏炼字艺术效果的能力。\n用字精当以追求表现力的最大化，是历代文人在文学创作中极为重视的问题，诗歌中尤其如此。本题要求赏析“软”“低”二字的艺术效果，需要学生借助联想和想象品味语言，并把自己的体验和感受用文字表达出来。\n“软”字用来形容斜风，传达出春风的温柔和轻柔。斜风拂过野桥上的柳条，柳条随风轻轻摇曳，给人一种柔和、舒适的感觉。这个字不仅描绘了春风的特质，还营造出一种宁静、和谐的氛围，使读者仿佛置身于春日的美景中，感受到春风的温暖和柔情。\n“低”字用来形容夕照，描绘了夕阳西下时光线逐渐变低的景象。夕阳的余晖洒在曲折的栏杆和花朵上，光线柔和而低垂，给人一种温馨、宁静的感觉。这个字不仅描绘了夕阳的特质，还增强了画面的层次感和立体感，使整个景象显得更加生动和富有诗意。…",
      "enStudy": null,
      "histStudy": null,
      "politicsStudy": null,
      "mathStudy": null,
      "diagramSvg": "",
      "imageUrl": "",
      "sourceFileName": "2024年普通高等学校招生全国统一考试（全国甲卷）语文",
      "reviewStatus": "unreviewed"
    },
    "extraItem": {
      "qId": "qb_gpt_mwnic0w9_13_s4qr",
      "stage": "senior",
      "subjectKey": "cn",
      "subjectLabel": "语文",
      "chapterTitle": "专题12 古代诗歌鉴赏",
      "manualNodeId": "senior_cn_c12_i4",
      "manualNodeTitle": "知识4 古代诗歌的思想内容",
      "difficulty": "基础",
      "questionType": "选择",
      "stem": "阅读下面诗歌，回答后面问题。\n次韵钱逊叔泛舟虹桥①\n宋·吕本中\n半篙春涨绿平溪，二月江城草色齐。\n舟比蜉蝣千顷外，□同斥鷃一枝栖②。\n野桥柳线斜风软，曲槛花光夕照低。\n却讶探骊人不至③，清樽画航倩分题④。\n[注]①次韵：依次用所和诗中的韵作诗。②本句首字原缺。③探骊：这里指精通写诗作文。④分题：诗人聚会，分题目而赋诗。\n\n下列对这首诗的理解和赏析，不正确的一项是（ ）",
      "options": [
        "A. 诗歌开篇写春水、草色，围绕色彩落笔，营造出一种愉悦的情感氛围。",
        "B. 春水新涨，水面辽阔宽广，在波间漂浮的船只显得如同蜉蝣一样细小。",
        "C. 斥鷃见于《庄子·逍遥游》，用来与鹏做对比，因此诗中缺字应是“鹏”。",
        "D. 诗歌的尾联写到了“分题”，以此收束，与题目中的“次韵”形成照应。"
      ],
      "answer": "C",
      "analysis": "本题考查学生对诗歌解读中存在问题进行逻辑判断及对课文内容的理解和分析的能力。\nC.“……对比，因此诗中缺字应是‘鹏’”错误，前后不构成因果关系。缺字一句可以有两种解释：一是缺字表示的事物与斥鷃一起栖息在树枝上；二是该事物像斥鷃一样栖息在树枝上。参照上句中的“比”字，后一种理解符合原意的可能性较大。但无论是哪一种理解，缺字都不可能是“鹏”字。鹏与斥鷃是《逍遥游》用来论述“小大之辨”的两个例证，斥鷃是一种小鸟，是可以栖息在树枝之上的；而鹏则庞大得不可思议，它“背若泰山，翼若垂天之云”，无法想象它可以在树枝上栖息。当然，“一枝”也可能是一个比喻，用来表示狭窄的空间，那也同样不是鹏所能栖息的。\n故选C。",
      "enStudy": null,
      "histStudy": null,
      "politicsStudy": null,
      "mathStudy": null,
      "diagramSvg": "",
      "imageUrl": "",
      "sourceFileName": "2024年普通高等学校招生全国统一考试（全国甲卷）语文",
      "reviewStatus": "unreviewed"
    }
  }
];
