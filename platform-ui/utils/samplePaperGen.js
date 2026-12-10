/* ==========================================================================
   Local Demo Exam Sheet Generator (Canvas -> PNG Data URL)
   Generates realistic printed math / English test sheet previews locally so
   reviewers can test image preview, zoom, mock OCR, and human review without
   needing an external file or remote image URL.
   ========================================================================== */
(function (global) {
  'use strict';

  var NS = global.EduPlatform = global.EduPlatform || {};

  function createPaperImage(kind) {
    var canvas = document.createElement('canvas');
    canvas.width = 920;
    canvas.height = 1180;
    var ctx = canvas.getContext('2d');

    ctx.fillStyle = '#fdfdfc';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle paper border
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

    // Privacy mask bar at top
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(48, 44, 320, 34);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('姓名/学校信息已遮挡（演示样卷）', 62, 66);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 26px sans-serif';
    if (kind === 'english') {
      ctx.fillText('八年级（上）英语期中能力评估样卷（节选）', 48, 122);
      ctx.font = '15px sans-serif';
      ctx.fillStyle = '#475569';
      ctx.fillText('说明：仅供本地上传预览与题干结构人工复核演示，不含真实分数结论', 48, 152);

      var engLines = [
        '一、单项选择（每小题 2 分，共 6 分）',
        '1. — Could you please tell me ____ the science museum opens?',
        '   — At 9:00 a.m. every Tuesday to Sunday.',
        '   A. when     B. where     C. why     D. who',
        '',
        '2. The robot ____ by the junior high students won first prize yesterday.',
        '   A. invented   B. inventing   C. invents   D. to invent',
        '',
        '3. If it ____ tomorrow, our offline study camp will move to Room 302.',
        '   A. rain   B. rains   C. will rain   D. rained',
        '',
        '二、语法填空与短文理解（第 4 题 4 分，第 5 题 6 分）',
        '4. Although English grammar seems complex at first, practicing 15',
        '   minutes a day makes a huge difference. (写出句中让步状语从句引导词)',
        '',
        '5. 阅读短文并回答问题：Why did Lin Tao review his mistake notebook',
        '   before the retest? (用不少于 12 个词的完整英文句子作答)'
      ];
      ctx.fillStyle = '#0f172a';
      ctx.font = '18px sans-serif';
      engLines.forEach(function (line, idx) {
        ctx.fillText(line, 54, 210 + idx * 46);
      });
    } else {
      ctx.fillText('八年级（上）数学期中能力评估样卷（节选）', 48, 122);
      ctx.font = '15px sans-serif';
      ctx.fillStyle = '#475569';
      ctx.fillText('说明：仅供本地上传预览与题干结构人工复核演示，不含真实分数结论', 48, 152);

      var mathLines = [
        '一、选择题（每小题 3 分，共 6 分）',
        '1. 下列长度的三条线段，能组成三角形的是（    ）',
        '   A. 2, 3, 5      B. 3, 4, 8      C. 4, 5, 6      D. 1, 2, 4',
        '',
        '2. 已知点 A(2, -3) 关于 y 轴对称的点 A\' 坐标为（    ）',
        '   A. (-2, -3)     B. (2, 3)       C. (-2, 3)      D. (-3, 2)',
        '',
        '二、填空与解答题',
        '3. （4 分）分解因式：x² - 6x + 9 = ____________ 。',
        '',
        '4. （8 分）如图，在 △ABC 中，AB = AC，AD ⊥ BC 于点 D，',
        '   求证：△ABD ≅ △ACD，并说明 ∠BAD = ∠CAD 的理由。',
        '',
        '5. （本题卷面未标明满分）若二次根式 √(2x - 4) 在实数范围内',
        '   有意义，求 x 的取值范围，并求当 x = 10 时该式的值。'
      ];
      ctx.fillStyle = '#0f172a';
      ctx.font = '18px sans-serif';
      mathLines.forEach(function (line, idx) {
        ctx.fillText(line, 54, 210 + idx * 48);
      });

      // Simple geometry triangle illustration
      ctx.strokeStyle = '#1d63eb';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(680, 620);
      ctx.lineTo(590, 770);
      ctx.lineTo(770, 770);
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(680, 620);
      ctx.lineTo(680, 770);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = 'bold 16px sans-serif';
      ctx.fillStyle = '#1d63eb';
      ctx.fillText('A', 674, 610);
      ctx.fillText('B', 572, 782);
      ctx.fillText('D', 674, 792);
      ctx.fillText('C', 776, 782);
    }

    // Watermark pill
    ctx.fillStyle = 'rgba(109, 40, 217, 0.1)';
    ctx.fillRect(48, 1080, 824, 48);
    ctx.fillStyle = '#6d28d9';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('DEMO SAMPLE · 本地生成演示样卷图片（非真实考场扫描件）', 68, 1110);

    return canvas.toDataURL('image/png');
  }

  NS.SamplePaperGen = {
    createPaperImage: createPaperImage
  };
})(window);
