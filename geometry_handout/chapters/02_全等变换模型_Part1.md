# 全等变换模型 Part 1

本篇训练三个常见构造。看到两对等长和相同转角，先配旋转的原点与像点。看到一个中点且要搬边，就把它用作共同中点。看到两段和差且有可对齐的角或平行关系，就先截取或补齐一段。

每幅图左边是题图，右边用红色虚线标出构造或需要重描的关键线。浅蓝和浅黄标出要比较的三角形。做变式时先遮住右图和详解，写出首线和第一个可以证明的结论，再核对后续步骤。

## 手拉手模型

**本节目标**　看到共顶点的两对等长线段，先核对有向转角，再找哪两条连线互为旋转的像。会从这对连线的等长、垂直继续推到相似和面积比。

### 1. 标准模型｜先定转向，再配端点

![手拉手标准图，围绕同一中心逆时针转九十度](../assets/images/02_hand_model.png)

已知 $OA=OB$、$OC=OD$，从射线 $OA$ 到 $OB$、从射线 $OC$ 到 $OD$ 均逆时针转 $90^\circ$。把两组端点写在同一行：

$$
O\text{ 不动},\qquad A\longmapsto B,\qquad C\longmapsto D.
$$

**首线画法**　连接两个原点 $A,C$ 和两个像点 $B,D$。在图上把 $\triangle OAC$ 与 $\triangle OBD$ 涂成不同颜色。

**为什么这样画**　旋转同时把两条半径 $OA,OC$ 变成 $OB,OD$，所以夹角 $\angle AOC$ 与 $\angle BOD$ 相等。用 SAS 可得 $\triangle OAC\cong\triangle OBD$，于是 $AC=BD$。线段 $AC$ 的方向也随旋转改变 $90^\circ$，所以两条线段所在直线互相垂直。图中如两段本身没有相交，可延长至交点 $H$ 再看夹角。

**画图指令**　在纸上取点 $O$，在同一坐标系中分别描出 $A(5,0), C(3,3)$。绕 $O$ 把 $A,C$ 各逆时针转 $90^\circ$ 到 $B,D$，再分别连接 $A,C$ 与 $B,D$。同理，若两组都转 $60^\circ$，对应线段所在直线的锐夹角为 $60^\circ$。

**停下来辨一辨**　两组各自都转 $90^\circ$，一组顺时针、另一组逆时针，是否还能推出 $AC=BD$？条件不足。例如 $O(0,0)$、$A(3,0)$、$B(0,3)$、$C(3,4)$、$D(4,-3)$，两对半径等长，$AC=4$，$BD=2\sqrt{13}$。遇到这种摆法，先尝试把其中一对反向配对，再核对新的目标连线。

### 2. 母题｜旋转给垂直，垂直给面积比

**题面**　在边长为 $8$ 的正方形 $ABCD$ 中，点 $E$、$F$ 分别在边 $BC$、$AB$ 的内部，且 $BE=AF$。连接 $AE$、$DF$，两线交于点 $H$。

1. 求证 $AE=DF$，且 $AE\perp DF$。
2. 若 $AE=10$，求 $AH$ 和 $HF$。
3. 取消第（2）问的 $AE=10$，$E,F$ 仍按题设联动。设 $t=S_{\triangle AHF}/S_{\triangle AFD}$，求 $t$ 的所有可能值。当 $t=\dfrac15$ 时，求 $BE$。

![正方形手拉手母题，证连线垂直后在直角三角形内求高和面积比](../assets/images/02_hand_example.png)

**闭卷起手**　先写一对顶点的对应。想到 $A\longmapsto D$ 后，再问 $B$ 会去哪儿、边 $BC$ 会去哪儿。第二问单独描出 $\triangle AFD$，并想一想第一问得到的哪条垂直线可以成为这个三角形的高。

#### 从条件到首线

- **信号**　$AB=DA$ 来自正方形，$BE=AF$ 由题给，而且 $E$ 所在的边可以转到 $F$ 所在的边。
- **首线**　连接正方形两条对角线，交于 $O$。以 $O$ 为中心核对顺时针转 $90^\circ$ 的像。题面已经画出的 $AH$ 正好可以用作高。
- **目标转换**　第一问先拿到 $AH\perp DF$；第二问用同一个三角形的两种底、高求 $AH$；第三问绕开两块面积的分别计算，直接比较它们在 $DF$ 上的底长。

#### 详解

**（1）锁定同一次旋转。** 绕 $O$ 顺时针旋转 $90^\circ$，$A\longmapsto D$、$B\longmapsto A$、$C\longmapsto B$。所以线段 $BC$ 转到线段 $AB$，且原来离 $B$ 为 $BE$ 的点转到离 $A$ 为 $BE$ 的点。由 $BE=AF$，可知 $E\longmapsto F$。因此 $AE$ 的像是 $DF$，得到 $AE=DF$ 与 $AE\perp DF$。

**（2）先用面积求高，再配两个直角三角形。** 在直角三角形 $ABE$ 中，$BE=\sqrt{10^2-8^2}=6$，故 $AF=6$。射线 $AE$ 在 $\angle DAF$ 内，与边 $DF$ 交于 $H$。由第（1）问，$AH$ 是 $\triangle AFD$ 斜边上的高，且 $DF=AE=10$。

$$
\tfrac12 AD\cdot AF=\tfrac12 DF\cdot AH
\quad\Longrightarrow\quad AH=\frac{8\cdot 6}{10}=\frac{24}{5}.
$$

又 $\angle AHF=\angle DAF=90^\circ$，$\angle AFH=\angle DFA$，所以 $\triangle AFH\sim\triangle DFA$。对应比给出 $AF/DF=HF/AF$，故 $HF=AF^2/DF=18/5$。

**（3）分清共用的高与变动的底。** 设 $AF=BE=x$，由题设 $0<x<8$。沿用第（2）问的相似关系，$HF\cdot DF=AF^2=x^2$。两三角形以 $HF$、$DF$ 为底时共用高 $AH$。勾股定理给出 $DF^2=64+x^2$，因此

$$
t=\frac{HF}{DF}=\frac{x^2}{64+x^2}.
$$

由于 $0<x<8$，有 $0<t<\dfrac12$。反过来，任取 $t\in(0,\tfrac12)$，令 $x=8\sqrt{t/(1-t)}$，便有 $0<x<8$；在 $AB$、$BC$ 上分别取 $AF=BE=x$ 就能实现这个面积比。所以 $t$ 的范围为 $(0,\tfrac12)$。令 $t=\dfrac15$，得到 $5x^2=64+x^2$，故 $BE=x=4$。

**得分检查**　首问写明 $E\longmapsto F$ 的依据；第二问写出相似的顶点顺序；第三问保留 $0<x<8$ 并验证区间内的比值都能取到。若把第（2）问的 $x=6$ 带入第（3）问，就只算出了一个位置。

### 3. 换背景变式｜正六边形的分点

**先独作，再看提示。** 正六边形 $ABCDEF$ 的顶点按逆时针顺序排列，中心为 $O$，边长为 $4$。点 $P$ 在线段 $AC$ 上且 $AP:PC=1:2$。另有点 $Q$，满足 $OP=OQ$，从射线 $OP$ 到 $OQ$ 逆时针转 $60^\circ$。

1. 证明 $Q$ 在线段 $BD$ 上，并求直线 $AC$ 与 $BD$ 所成的锐角。
2. 求 $BQ$ 和 $QD$。

![正六边形分点变式，原线段和六十度旋转后的对应线段](../assets/images/02_hand_variant.png)

**分流提示**　正方形换成正六边形后，先数一个中心角有多少度。不能只配 $P$ 的像，还要配它所在整条线段的两个端点。

#### 变式答案

**（1）配端点和分点。** 正六边形相邻顶点所对的中心角为 $360^\circ/6=60^\circ$。绕 $O$ 逆时针转 $60^\circ$，有 $A\longmapsto B$、$C\longmapsto D$。由 $OP=OQ$ 和题给转向知 $P\longmapsto Q$。所以整个线段 $AC$ 转为线段 $BD$，且按原来的点序有 $A,P,C\longmapsto B,Q,D$。$Q$ 在线段 $BD$ 上，两条直线的锐夹角为 $60^\circ$。

**（2）先求跨一个顶点的弦。** 取 $AC$ 的中点 $M$。在等腰三角形 $ABC$ 中，$AB=BC=4$，$\angle ABC=120^\circ$，所以 $BM\perp AC$、$\angle ABM=60^\circ$。由 $BM=4\cos60^\circ=2$，得 $AM=\sqrt{4^2-2^2}=2\sqrt3$，从而 $AC=4\sqrt3$。

旋转保持分点对应和长度，有 $BQ=AP=AC/3=4\sqrt3/3$，$QD=PC=2AC/3=8\sqrt3/3$。

**迁移验收**　遮住解析，分别为正方形和正六边形写出「中心、转角、两对端点」。若只写出了 $P\longmapsto Q$，再问自己哪两个已知端点能把 $Q$ 的位置一起锁定。

## 倍长中线模型

### 从条件决定首线

**触发条件。** 图中已有一条中线，目标又涉及中线的两倍、两侧边的长度或夹角、两个三角形的面积，或只缺四边形一条对角线的另一个半段。优先尝试把一个中点用成两条线段的共同中点。

**构造口诀。** 沿中线穿过中点，等长再走一段。连回底边端点，用对顶角配两边。

![倍长中线的标准构造与对应三角形](../assets/images/02_median_model.png)

在 $\triangle ABC$ 中，$M$ 是 $BC$ 的中点。延长 $AM$ 到 $N$，使 $MN=AM$，连接 $CN$。图中单刻痕标出已知的 $BM=CM$，双刻痕标出新构造的 $AM=NM$。由于 $\angle AMB=\angle NMC$，有

$$
\triangle AMB\cong\triangle NMC\quad(\mathrm{SAS}).
$$

所以 $AB=NC$。由全等所得 $\angle ABM=\angle NCM$，又有 $AB\parallel NC$。若再连 $BN$，$M$ 同时平分 $AN$、$BC$，四边形 $ABNC$ 是平行四边形。**需要比较边长时通常只连一条新边。需要证平行四边形或引出另一组对边时，再补另一条。**

| 中点旁边还有什么信号 | 首线或判定 |
|---|---|
| 目标含 $2AM$，或需把 $AB$ 搬到 $AC$ 附近 | 倍长 $AM$ 到 $N$，连 $CN$ |
| 同一三角形有两个中点，目标是平行或一半 | 连接两中点，试中位线 |
| 直角与斜边中点同时出现，目标是三段等长 | 连直角顶点与斜边中点 |
| 对角线只知一条已平分，目标是证另一条也平分 | 先构造另一半，再用平行或角关系证明新点与原顶点重合 |
| 目标是面积平分，且两个小三角形同高 | 连顶点与底边中点，先比较底边 |

**先让学生回答。** 给定 $M$ 为 $BC$ 的中点，要把 $AB$ 搬成一条与 $AC$ 同处于某个三角形的边，这条新边应落在哪两个端点之间？若要得到 $\triangle ACN$，应将 $AB$ 搬成 $CN$，再反推 $A$ 与 $N$ 分别在 $M$ 两侧等距。

### 武汉中考风格母题｜从搬边到等面积再到角度

在 $\triangle ABC$ 中，$M$ 是边 $BC$ 的中点，已知 $AB=5$，$AC=12$。

1. 在射线 $AM$ 上确定点 $N$，使 $CN=AB$ 且 $CN\parallel AB$，写出作法并证明。
2. 求证 $S_{\triangle ACN}=S_{\triangle ABC}$。
3. 若 $AM=\dfrac{13}{2}$，判断 $\angle BAC$ 的大小，求 $BC$ 和 $S_{\triangle ABC}$。

![母题的一般位置与搭建后的倍长中线](../assets/images/02_median_example.png)

图为前两问的一般位置。第 3 问加入长度条件后所得的直角由计算证明。

**完整思维链。** 第 1 问的目标边 $CN$ 一端在 $C$，原边 $AB$ 一端在 $B$，而 $B$ 与 $C$ 已关于 $M$ 中心对称。将另一端 $A$ 放到它关于 $M$ 的对应位置，即可得到 $N$。第 2 问的两块面积都含 $\triangle ACM$。分别用 $BC$、$AN$ 作为承载底边的直线，可各找一块与它等面积的三角形。第 3 问把 $AM$ 倍长后，$5$、$12$、$13$ 集中在 $\triangle ACN$，先判新图的直角，再用第 1 问的平行搬回原图。

**逐问详解**

1. 延长 $AM$ 到 $N$，使 $MN=MA$，连接 $CN$。由中点知 $BM=CM$，又有 $AM=NM$ 及对顶角 $\angle AMB=\angle NMC$，所以 $\triangle AMB\cong\triangle NMC$（SAS）。故 $CN=AB$，且 $\angle ABM=\angle NCM$。这一对内错角相等，所以 $CN\parallel AB$。
2. $\triangle ABM$ 与 $\triangle ACM$ 从 $A$ 向直线 $BC$ 作高时同高，且 $BM=CM$，所以 $S_{\triangle ABM}=S_{\triangle ACM}$。$\triangle ACM$ 与 $\triangle NCM$ 从 $C$ 向直线 $AN$ 作高时同高，且 $AM=NM$，所以 $S_{\triangle ACM}=S_{\triangle NCM}$。两边各加上 $S_{\triangle ACM}$，得到

   $$
   S_{\triangle ABC}=2S_{\triangle ACM}=S_{\triangle ACN}.
   $$

3. $AN=2AM=13$，$CN=AB=5$。在 $\triangle ACN$ 中，

   $$
   AC^2+CN^2=12^2+5^2=13^2=AN^2.
   $$

   由勾股定理的逆定理，$\angle ACN=90^\circ$。又因为 $CN\parallel AB$，所以 $AC\perp AB$，即 $\angle BAC=90^\circ$。在 $\triangle ABC$ 中，$BC=\sqrt{5^2+12^2}=13$。由第 2 问和直角三角形面积公式，

   $$
   S_{\triangle ABC}=S_{\triangle ACN}=\frac{1}{2}\cdot12\cdot5=30.
   $$

**失分提醒。** 取 $N$ 时写清「延长 $AM$ 过 $M$」，以及等长的是 $AM$ 与 $MN$。写全等式时，$A$ 对应 $N$、$B$ 对应 $C$、$M$ 对应 $M$。第 3 问先得到 $\angle ACN=90^\circ$，用 $CN\parallel AB$ 后才能判 $\angle BAC=90^\circ$。

### 换背景变式｜四边形里找另一条对角线的中点

凸四边形 $ABCD$ 的对角线 $AC$、$BD$ 交于 $O$，已知 $AB\parallel CD$，且 $AO=CO$。

1. 证明 $BO=DO$，并判断四边形 $ABCD$ 的形状。
2. 若另有 $AC\perp BD$、$AO=4$、$BO=3$，判定它是哪类特殊平行四边形，求边长和面积。

![变式中相交的两条对角线与对应三角形](../assets/images/02_median_variant.png)

图中的直角记号对应第 2 问的新增条件。先遮住解析独立写出第一条构造。

**起手分析。** 把 $AC$ 当作 $\triangle ABC$ 的底边，$O$ 是中点，$BO$ 是中线。目标仍是「另一半等长」，先假想延长 $BO$ 得到一个新点，再证明它必须是 $D$。

**变式答案与证明**

1. 延长 $BO$ 到 $E$，使 $OE=OB$，连接 $CE$。由 $AO=CO$、$BO=EO$，且 $\angle AOB=\angle COE$（对顶角），得 $\triangle AOB\cong\triangle COE$（SAS），所以 $\angle BAO=\angle ECO$，进而 $AB\parallel CE$。已知 $CD\parallel AB$，过 $C$ 与 $AB$ 平行的直线只有一条，故直线 $CE$ 与 $CD$ 重合。又 $E$、$D$ 都在直线 $BD$ 上，而直线 $CD$ 与 $BD$ 交于 $D$，故 $E$ 与 $D$ 重合。于是 $BO=DO$。两条对角线互相平分，所以 $ABCD$ 是平行四边形。
2. 由 $AC\perp BD$，$\triangle AOB$ 和 $\triangle COB$ 都是直角三角形。$AO=CO=4$，$OB=3$，所以 $AB=BC=\sqrt{4^2+3^2}=5$。平行四边形的两条邻边相等，故 $ABCD$ 是菱形。对角线 $AC=8$、$BD=6$。沿 $AC$ 分成两个三角形，分别以 $BO$、$DO$ 为高，面积和为 $\dfrac12\cdot 8\cdot(3+3)=24$。

**验收追问。** 删掉 $AB\parallel CD$，还能证明 $E=D$ 吗？不能。可取 $A=(-2,0)$、$B=(0,-1)$、$C=(2,0)$、$D=(0,3)$，两条对角线交于原点，$AO=CO$，但 $BO=1\ne3=DO$。

## 截长补短模型

**本节目标**　题目给出两段的和或差时，先把它们放到同一直线上。再用全等或平移，把新段送进能证明、能计算的三角形。

### 1. 标准模型｜长边截等，短边可延

![截长补短标准图，在长边截取与短边等长的一段，比较角平分线两侧的三角形](../assets/images/02_segment_model.png)

在 $\triangle ABC$ 中，$AB>AC$，$AD$ 是 $\angle BAC$ 的内角平分线，$D$ 在边 $BC$ 上。目标出现 $AB-AC$，并且需要和 $BD$、$DC$ 建立关系。

| 条件信号 | 作线口诀与画法 | 构造后马上得到 |
| --- | --- | --- |
| 两段分开，目标有 $AB-AC$，且 $AB$ 较长 | 长边截等。在 $AB$ 上取 $E$ 使 $AE=AC$，连 $DE$ | $BE=AB-AC$，$DE=DC$，三段归入 $\triangle BDE$ |
| 希望把同一个差放在 $C$ 的外侧 | 短边补长。沿射线 $AC$ 越过 $C$ 取 $F$ 使 $AF=AB$，连 $DF$ | $CF=AB-AC$，$DF=DB$，三段归入 $\triangle CDF$ |

**为什么这样画**　取 $E$ 后，$AE=AC$ 由构造得到，$AD$ 是公共边，$\angle EAD=\angle CAD$ 来自角平分，所以 $\triangle EAD\cong\triangle CAD$（SAS）。角平分线把 $C$ 的位置搬到长边上的 $E$，也把长度 $DC$ 搬成 $DE$。$AB-AC$ 已经变成 $BE$，于是可以在 $\triangle BDE$ 中用勾股、三边关系或面积。

**画图指令**　先画从同一点 $A$ 出发的两条边，使 $AB>AC$。连 $BC$，让角平分线交 $BC$ 于 $D$。从 $A$ 起沿 $AB$ 量出与 $AC$ 相同的长度，标为 $AE$，最后连 $DE$。把 $AE$ 与 $AC$ 画成同样的等长记号，描出 $\triangle EAD$ 和 $\triangle CAD$。

**停下来辨一辨**　截在长边上时，先核对点序 $A,E,B$。若 $AB=AC$，截点就落在 $B$，$BE=0$，后续的 $\triangle BDE$ 会退化。若 $AB<AC$，应重新选较长的边，或改在短边的延长线上补长。

### 2. 母题｜从一个边长差求两边与面积

**题面**　在 $\triangle ABC$ 中，$AB>AC$，$AD$ 平分 $\angle BAC$，交边 $BC$ 于点 $D$。

1. 在线段 $AB$ 上取一点 $E$，使 $BE$ 表示 $AB-AC$。说明作法并证明 $DE=DC$。
2. 若第（1）问中的 $DE\perp BC$，且 $BD=4,\ DC=3$，求 $AB-AC$、$AB$ 与 $AC$。
3. 在第（2）问条件下，求 $S_{\triangle ABC}:S_{\triangle BDE}$ 和 $S_{\triangle ABC}$。

![截长补短母题，截点 E 把原边长差移入直角三角形，图示第2问的位置](../assets/images/02_segment_example.png)

**闭卷起手**　先在纸上写 $BE=AB-AE$。为了让右边变成题目要求的差，$AE$ 应该取多长？新线 $DE$ 画出来后，分别圈出题给的直角、可搬来的直角边和能用勾股求出的边。

#### 从条件到首线

- **信号**　$AB-AC$ 是两条边的差。$AD$ 两侧有一组相等的角，并共用 $AD$。
- **缺口**　先找出 $AB$ 上承接 $AC$ 的那一段，再把 $DC$ 搬到以差值为边的三角形中。
- **首线**　在长边 $AB$ 上截取 $AE=AC$，连接 $DE$。
- **得分落点**　全等给出 $DE=DC$，垂直让 $BE$ 成为直角三角形的斜边，面积比再把 $AB$ 与 $AC$ 的比例补出来。

#### 详解

**（1）先造出差，再证对应边。** 因 $AB>AC$，可在线段 $AB$ 的内部取点 $E$，使 $AE=AC$。由点序 $A,E,B$ 得

$$
BE=AB-AE=AB-AC.
$$

又 $AD=AD$，$\angle EAD=\angle CAD$，由 SAS 得 $\triangle EAD\cong\triangle CAD$，所以 $DE=DC$。

**（2）用直角三角形求差，用等面积换成两边之比。** 由第（1）问，$DE=DC=3$。因为 $DE\perp BC$，所以在 $\mathrm{Rt}\triangle BDE$ 中

$$
BE=\sqrt{BD^2+DE^2}=\sqrt{4^2+3^2}=5,
\qquad AB-AC=5.
$$

接下来把同一个面积比写两次。$\triangle ABD$ 与 $\triangle ACD$ 以 $BD,DC$ 为底时共用从 $A$ 到直线 $BC$ 的高，面积比为 $4:3$。另一方面，$\triangle ADE$ 与 $\triangle ACD$ 全等，面积相等。$\triangle ABD$ 与 $\triangle ADE$ 以 $AB,AE$ 为底时共用从 $D$ 到直线 $AB$ 的高，故

$$
\frac{4}{3}
=\frac{S_{\triangle ABD}}{S_{\triangle ACD}}
=\frac{S_{\triangle ABD}}{S_{\triangle ADE}}
=\frac{AB}{AE}
=\frac{AB}{AC}.
$$

设 $AB=4k,\ AC=3k$。由 $AB-AC=5$ 得 $k=5$，故 $AB=20,\ AC=15$。

**（3）以共用的高串起两组面积比。** $\triangle ABD$ 与 $\triangle BDE$ 以 $AB,BE$ 为底时，共用从 $D$ 到直线 $AB$ 的高，所以

$$
\frac{S_{\triangle ABD}}{S_{\triangle BDE}}=\frac{20}{5}=4.
$$

由第（2）问，$S_{\triangle ACD}:S_{\triangle ABD}=3:4$，所以

$$
\frac{S_{\triangle ABC}}{S_{\triangle BDE}}
=\left(1+\frac34\right)\times4=7.
$$

直角三角形 $BDE$ 的面积为 $\tfrac12\times4\times3=6$，因此面积比为 $7:1$，且 $S_{\triangle ABC}=42$。

**得分检查**　先写 $BE=AB-AE$，再写全等的三项依据。面积比每换一次底，就交代共用的是哪个顶点到哪条直线的高。第（2）问的垂直是该问新增条件，答第（1）问时仍按一般图形证明。

### 3. 换背景变式｜把两底之差塞进直角三角形

**先独作，再看提示。** 一个等腰梯形展牌 $ABCD$ 的短底为 $AD$，长底为 $BC$，两腰 $AB=CD=13$，且 $BC-AD=10$。

1. 求展牌的高。
2. 若对角线 $AC$ 与 $BD$ 互相垂直，求上、下底长度和展牌面积。

![等腰梯形展牌变式，从上底两端作高，把两底差分到下底两端](../assets/images/02_segment_variant.png)

**分流提示**　从三角形切换到梯形后，仍先问「哪条边能从长底中截出来，恰好等于短底？」再问余下的两段为什么相等。

#### 变式答案

**（1）把短底平移到长底上，再把差均分到两端。** 从 $A,D$ 分别向 $BC$ 作垂线，垂足为 $H,K$。取 $AD,BC$ 的中点 $M,N$，$MN$ 为等腰梯形的对称轴。两垂足关于 $MN$ 对称，且矩形 $AHKD$ 给出 $HK=AD<BC$，故 $H,K$ 均在线段 $BC$ 上，点序为 $B,H,K,C$。

又 $AH=DK$，$AB=DC$，由 HL 得 $\triangle AHB\cong\triangle DKC$，所以 $BH=KC$。于是 $BH+KC=BC-HK=BC-AD=10$，每段为 $5$。在 $\mathrm{Rt}\triangle AHB$ 中

$$
AH=\sqrt{13^2-5^2}=12.
$$

**（2）把两底的和从两段高里找回来。** 设对角线交于 $O$。由轴对称，$O$ 在 $MN$ 上，且 $O$ 在两底之间。由 $AC\perp BD$，$\triangle AOD$ 与 $\triangle BOC$ 都是以 $O$ 为直角顶点的三角形。$OM,ON$ 分别是斜边中线，所以

$$
OM=\frac{AD}{2},
\qquad ON=\frac{BC}{2},
\qquad OM+ON=MN=12.
$$

因此 $AD+BC=24$，再与 $BC-AD=10$ 联立，得到 $AD=7,\ BC=17$。面积为 $\frac{24\times12}{2}=144$。

**迁移验收**　分别指给同伴看：母题的差是 $BE$，单独成为直角三角形的一边。梯形的差是 $BH+KC$，先各取一半再进入直角三角形。两题都在动笔计算前完成了等长替换。
