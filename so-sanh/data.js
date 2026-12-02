/* Public data for the "More Detail" comparison page (so-sanh/), linked from the deck's Compare slide.
   Rival brokers, MIB and IB reward tiers are NOT here: they come from ../locked.js (built from private/ by
   scripts/lock.mjs, key data.bidding.brokers + data.mibTiers + data.ibTiers), like the deck's locked slides.
   TMGM: rebate table October 2026. Texts are T(vi, en, zh) — zh is Simplified Chinese. 12 words max per vi sentence. */
(function (root) {
  const T = (vi, en, zh) => ({ vi, en, zh });

  const DATA = {
    updated: "2026-12-01",
    // Reply address for the call-to-action button. Empty = the button is hidden and only the text shows.
    contact: { email: "" },
    // Shared calculator inputs (one set for every tab). swapFee = swap the IB's direct clients pay per month.
    defaults: { lotsFx: 1000, lotsGold: 1400, deposit: 340000, share: 0, swapFee: 4000 },
    sliders: {
      lotsFx: { min: 0, max: 3000, step: 50 },
      lotsGold: { min: 0, max: 3000, step: 50 },
      deposit: { min: 0, max: 600000, step: 10000 },
      share: { min: 0, max: 90, step: 5 },
      swapFee: { min: 0, max: 20000, step: 500 },
    },
    curveMax: 5000, // x axis of the income-by-lots charts (total lots a month)

    // Monthly swap rebate (TMGM IB policy, direct clients): pct when net deposit is OVER nd. Paid to the IB wallet.
    swapTiers: [
      { nd: 5000, pct: 30 },
      { nd: 10000, pct: 40 },
      { nd: 30000, pct: 50 },
    ],

    // TMGM accounts: official rebate table (TMGM_DOC/TMGM Full Rebate Table MIB - EN.pdf, forex / bullion).
    // kind = row in the account ladder: raw (ECN, client pays a fee: Edge 7 USD/lot FX, 5 USD/lot gold),
    // low (no fee, low spread), mid (no fee, mid rebate), std (standard), high (high rebate).
    // The tab headline compares STD with each rival's standard account. peek = figure hidden until the view code.
    accounts: [
      { name: "Edge", kind: "raw", fx: 2, gold: 2, costFx: 7, costGold: 15, q4: true },
      { name: "Classic", kind: "low", fx: 4, gold: 4, costFx: 9, costGold: 17 },
      { name: "Prime", kind: "mid", fx: 7, gold: 10, costFx: 12, costGold: 24 },
      { name: "STD", kind: "std", fx: 10, gold: 20, costFx: 18, costGold: 33 },
      { name: "STD05", kind: "high", fx: 15, gold: 23, costFx: 22, costGold: 36, peek: true },
    ],
    pitchAccount: "STD",

    // Q4 ECN/Edge IB promotion: rate = base × (1 + up%), Edge only, 1 Oct – 31 Dec 2026.
    ecn: {
      base: { fx: 2, gold: 2 },
      tiers: [
        { min: 5000, max: 49999, fxUp: 50, goldUp: 25 },
        { min: 50000, max: 99999, fxUp: 80, goldUp: 35 },
        { min: 100000, max: 199999, fxUp: 100, goldUp: 45 },
        { min: 200000, max: 399999, fxUp: 150, goldUp: 55 },
        { min: 400000, max: null, fxUp: 150, goldUp: 75 },
      ],
      period: { from: "2026-10-01", to: "2026-12-31" },
    },

    // MIB and IB reward tiers: filled from locked.js at start (data.mibTiers, data.ibTiers); needs ibMinActive active clients.
    mibTiers: [],
    ibTiers: [],
    ibMinActive: 5,

    // "Long game" simulation defaults (illustrative): a group of direct clients with deposits spread evenly
    // between depMin and depMax, the same lots per client each month, gross = result before costs (% of deposit
    // per month), a client stops when only stop% of the deposit is left.
    longevity: { clients: 50, depMin: 1000, depMax: 10000, lots: 10, gross: 0, stop: 20, months: 24, single: 5000 },
    // TMGM accounts tried against each rival account in the long-game section (Q4 ECN not counted there).
    longCandidates: ["Edge", "Classic", "Prime", "STD"],

    // What TMGM gives beyond the rebate (compared row by row with each rival).
    tmgm: {
      mib: true,
      ibPay: "month",
      credit: { bands: [[50]], max: 10000, losable: false, until: "2026-12-31" },
      points: { usd: 1, cash: true },
    },

    // TMGM 13th Trading Competition (TMGM_DOC/Promotion/TMGM 2026 13th Trading Competition-ENG.pdf).
    // Shown until registration closes (regTo). Not open to accounts registered in Australia or the UK, or cent accounts.
    competition: {
      start: "2026-11-02", regTo: "2027-01-17", end: "2027-01-31",
      pool: 380000, eliteFirst: 85000, stdFirst: 10000, stdGroups: 5,
      weekly: 500, weeklyWinners: 4, monthly: 1500, monthlyWinners: 2, depSea: 300, dep: 500,
    },

    // Rivals: filled from locked.js at start (data.bidding.brokers). Fields: see README "Update the numbers".
    brokers: [],

    ui: {
      title: T("TMGM so với {n} sàn", "TMGM vs {n} brokers", "TMGM 对比 {n} 家平台"),
      eyebrow: T("SO SÁNH CHO IB · 12/2026", "FOR IBs · 12/2026", "IB 对比 · 2026/12"),
      tabOverview: T("Tổng quan", "Overview", "总览"),
      tabsLabel: T("Chọn sàn để so sánh", "Choose a broker to compare", "选择对比平台"),
      pickBroker: T("Chọn sàn", "Choose broker", "选择平台"),
      langLabel: T("Ngôn ngữ", "Language", "语言"),
      anon: T("Sàn {x}", "Broker {x}", "平台 {x}"),
      est: T("ước tính", "estimate", "估算"),
      ecnBanner: T("Q4 ECN: rebate Edge tới +150% FX, +75% vàng.", "Q4 ECN: Edge rebates up to +150% FX, +75% gold.", "Q4 ECN：Edge 返佣外汇最高 +150%，黄金 +75%。"),
      daysLeft: T("Còn {d} ngày", "{d} days left", "剩 {d} 天"),

      // Overview
      o1Title: T("Cùng mạng lưới. TMGM trả nhiều nhất trong {n} sàn.", "Same network. TMGM pays the most of {n} brokers.", "同样的客户网络，TMGM 在 {n} 家平台中返佣最高。"),
      o1Sub: T("Tài khoản tiêu chuẩn. Cùng khối lượng giao dịch.", "Standard accounts. Same trading volume.", "标准账户，同等交易量。"),
      k1: T("Rebate vàng mỗi lot", "Gold rebate per lot", "每手黄金返佣"),
      k1d: T("Hạng {r}/{n}", "Rank {r} of {n}", "排名 {r}/{n}"),
      k2: T("Khách trả 1 USD, bạn nhận", "Client pays $1, you keep", "客户付 1 美元，您拿回"),
      k2d: T("Cao nhất {n} sàn", "Highest of {n}", "{n} 家中最高"),
      dotsCap: T("Xếp hạng rebate tháng, cùng khối lượng", "Monthly rebate ranking, same volume", "同等交易量下的月返佣排名"),

      o2Title: T("Rebate vàng {v} USD/lot. Hạng {r}/{n}.", "Gold rebate USD {v} per lot. Rank {r} of {n}.", "黄金返佣每手 {v} 美元，排名 {r}/{n}。"),
      o2Note: T("Tài khoản không phí hoa hồng. Vạch đứt: trung vị sàn khác.", "Commission-free accounts. Dashed line: other brokers' median.", "免佣账户。虚线：其他平台中位数。"),
      fxPerLot: T("FX, USD mỗi lot", "FX, USD per lot", "外汇，每手美元"),
      goldPerLot: T("Vàng, USD mỗi lot", "Gold, USD per lot", "黄金，每手美元"),
      median: T("Trung vị {v}", "Median {v}", "中位数 {v}"),

      o3Title: T("Khách trả 1 USD, bạn nhận {v}¢.", "Your client pays $1. You keep {v}¢.", "客户付 1 美元，您拿回 {v} 美分。"),
      o3Note: T("Phần phí vàng của khách quay về IB.", "Share of the client's gold cost paid to the IB.", "客户黄金成本中返给 IB 的比例。"),
      toYou: T("Về bạn", "To you", "归您"),
      toBroker: T("Sàn giữ", "Broker keeps", "平台保留"),
      coinsOf: T("{v}¢ mỗi 1 USD", "{v}¢ of every $1", "每 1 美元中 {v} 美分"),

      o4All: T("Ở mọi mức lot, TMGM trả nhiều nhất.", "At every volume, TMGM pays the most.", "任何交易量下，TMGM 都付得最多。"),
      o4From: T("Từ {x} lot/tháng, TMGM trả nhiều nhất.", "From {x} lots a month, TMGM pays the most.", "每月 {x} 手起，TMGM 付得最多。"),
      o4None: T("Thu nhập tháng theo số lot.", "Monthly income by volume.", "按交易量的月收入。"),
      o4Note: T("Rebate bạn giữ, cộng KM của từng sàn. Kéo để đổi số.", "Rebate you keep plus each broker's rewards. Drag to change.", "您保留的返佣加各平台奖励。拖动可修改。"),
      others: T("Các sàn khác", "Other brokers", "其他平台"),
      here: T("Bạn: {x} lot", "You: {x} lots", "您：{x} 手"),
      lotsFx: T("Lot FX mỗi tháng", "FX lots a month", "每月外汇手数"),
      lotsGold: T("Lot vàng mỗi tháng", "Gold lots a month", "每月黄金手数"),
      deposit: T("Net deposit (USD)", "Net deposit (USD)", "净入金（美元）"),
      share: T("Chia cho Sub-IB", "Shared with sub-IBs", "分给子代理"),
      swapFee: T("Swap khách trả mỗi tháng (USD)", "Clients' swap a month (USD)", "客户每月隔夜利息（美元）"),
      reset: T("Về mặc định", "Reset", "恢复默认"),
      perMonth: T("USD/tháng", "USD/month", "美元/月"),

      o5Title: T("KM cho IB: TMGM có đủ {a}. Sàn khác nhiều nhất {b}.", "IB rewards: TMGM has all {a}. Others have {b} at most.", "IB 奖励：TMGM {a} 项全有，其他平台最多 {b} 项。"),
      o5Note: T("KM và quyền lợi ngoài rebate, theo khảo sát 7 sàn SEA.", "Rewards and perks beyond the rebate, from a survey of 7 SEA brokers.", "返佣以外的奖励和福利，依据东南亚 7 家平台调研。"),
      fMib: T("KM MIB hằng tháng", "Monthly MIB rewards", "每月 MIB 奖励"),
      fSwap: T("Hoàn swap về ví IB", "Swap rebate to the IB", "隔夜利息返还 IB"),
      fIbPay: T("Thưởng IB", "IB rewards", "IB 奖励"),
      fCredit: T("Credit cho khách", "Client credit", "客户赠金"),
      fPoints: T("Điểm thưởng cho khách", "Client reward points", "客户积分"),
      yes: T("Có", "Yes", "有"),
      no: T("Không", "No", "无"),
      unknown: T("Chưa rõ", "Not known", "未知"),
      swapTm: T("Tới 50%/tháng", "Up to 50%/month", "每月最高 50%"),
      swap0: T("0: khách swap-free", "0: swap-free clients", "0：客户免隔夜利息"),
      swapNo: T("Không hoàn", "None", "无返还"),
      payMonth: T("Mỗi tháng", "Every month", "每月"),
      payLife: T("Mốc trọn đời", "Lifetime milestones", "终身里程碑"),
      payFirst2: T("2 tháng đầu", "First 2 months", "前 2 个月"),
      creditV: T("{p}%, tới {m} USD", "{p}%, up to USD {m}", "{p}%，最高 {m} 美元"),
      keepable: T("không mất", "not lost", "不会扣除"),
      losable: T("mất được", "can be lost", "可被扣除"),
      pointsV: T("~{v} USD/lot", "~USD {v}/lot", "每手约 {v} 美元"),
      pointsCredit: T("Credit, mất được", "Credit, can be lost", "赠金，可被扣除"),
      lvGood: T("có đủ", "full", "完整"),
      lvMid: T("một phần hoặc chưa rõ", "partial or not known", "部分或未知"),
      lvWeak: T("không có", "none", "无"),

      o6Title: T("TMGM trả thưởng mỗi tháng, từ tháng đầu.", "TMGM pays rewards every month, from month one.", "TMGM 每月发放奖励，首月即可领取。"),
      o6Note: T("12 ô là 12 tháng. Ô đậm: tháng có thể nhận thưởng.", "12 boxes are 12 months. Filled: a month you can be paid.", "12 格代表 12 个月。实心：可领奖励的月份。"),
      lgPaid: T("Nhận được trong tháng", "Paid that month", "当月可领"),
      lgLife: T("Cộng dồn tới mốc", "Builds up to a milestone", "累计至里程碑"),

      o7Title: T("Bạn đang làm IB ở sàn nào?", "Which broker are you with now?", "您目前在哪家平台做 IB？"),
      o7Note: T("Bấm để xem so sánh chi tiết.", "Tap for the full comparison.", "点击查看详细对比。"),
      cardMore: T("+{v} USD/tháng rebate", "+USD {v}/month rebate", "每月返佣多 {v} 美元"),
      cardCta: T("Xem so sánh", "See comparison", "查看对比"),

      // Broker tab
      bEyebrow: T("TMGM SO VỚI {rival}", "TMGM VS {rival}", "TMGM 对比 {rival}"),
      b1Title: T("Rebate: TMGM hơn {rival} {v} USD/tháng.", "Rebates: TMGM pays USD {v} a month more than {rival}.", "返佣：TMGM 每月比 {rival} 多 {v} 美元。"),
      b1Sub: T("{fx} lot FX, {gold} lot vàng mỗi tháng. Tài khoản tiêu chuẩn.", "{fx} FX and {gold} gold lots a month. Standard accounts.", "每月外汇 {fx} 手、黄金 {gold} 手。标准账户。"),
      fx: T("FX", "FX", "外汇"),
      gold: T("Vàng", "Gold", "黄金"),
      b3Win: T("Ở {lots} lot, bạn nhận thêm {v} USD/tháng.", "At {lots} lots, you earn USD {v} more a month.", "{lots} 手时，您每月多赚 {v} 美元。"),
      b3From: T("Từ {x} lot/tháng, TMGM trả nhiều hơn.", "From {x} lots a month, TMGM pays more.", "每月 {x} 手起，TMGM 付得更多。"),
      b3Note: T("Rebate bạn giữ, cộng KM và hoàn swap.", "Rebate you keep, plus rewards and swap rebate.", "您保留的返佣，加奖励和隔夜利息返还。"),
      partKeep: T("Rebate bạn giữ", "Rebate you keep", "您保留的返佣"),
      partPromo: T("KM của sàn", "Broker rewards", "平台奖励"),
      partSwap: T("Hoàn swap", "Swap rebate", "隔夜利息返还"),
      incomeNow: T("Thu nhập tháng ở mức hiện tại", "Monthly income at these numbers", "当前数据下的月收入"),
      b4Title: T("{n} điểm KM TMGM hơn {rival}.", "{n} rewards where TMGM beats {rival}.", "TMGM 在 {n} 项奖励上胜过 {rival}。"),
      b4Note: T("Chỉ hiện những dòng TMGM hơn.", "Only rows where TMGM is ahead.", "仅显示 TMGM 领先的项目。"),
      b5Title: T("Sau {m} tháng còn {tm}/{c} khách. {rival}: {rv}.", "After {m} months, {tm} of {c} clients still trade. {rival}: {rv}.", "{m} 个月后，{c} 位客户中仍有 {tm} 位在交易。{rival}：{rv}。"),
      b5Note: T("Phí thấp hơn giữ khách lâu hơn. Hoa hồng đều hơn.", "Lower costs keep clients longer. Commissions stay steady.", "成本更低，客户留得更久，佣金更稳定。"),
      b5Pair: T("TMGM {tm} so với {rv}", "TMGM {tm} vs {rv}", "TMGM {tm} 对比 {rv}"),
      b5Active: T("Khách còn giao dịch", "Clients still trading", "仍在交易的客户"),
      b5Income: T("Hoa hồng {m} tháng", "Commission over {m} months", "{m} 个月佣金"),
      b5Assume: T("Giả định: {c} khách nạp 1.000–10.000 USD, mỗi người {l} lot/tháng, hòa vốn trước phí, dừng khi còn {s}% vốn.", "Assumes {c} clients depositing USD 1,000–10,000, {l} lots a month each, breaking even before costs, stopping at {s}% of their deposit.", "假设：{c} 位客户入金 1,000–10,000 美元，每人每月 {l} 手，未计成本时盈亏平衡，资金剩 {s}% 时停止。"),
      monthN: T("Tháng {m}", "Month {m}", "第 {m} 月"),
      b6Credit: T("Nạp {d} USD, khách có thêm {v} USD credit.", "Deposit USD {d}, get USD {v} credit.", "入金 {d} 美元，获得 {v} 美元赠金。"),
      b6Net: T("Vàng còn {tm} USD/lot sau rebate. {rival}: {rv}.", "Gold costs USD {tm} per lot after rebate. {rival}: {rv}.", "返佣后黄金每手成本 {tm} 美元。{rival}：{rv}。"),
      b6Note: T("Đường đứt: bonus bị trừ khi khách lỗ.", "Dashed line: bonus that is lost on losses.", "虚线：亏损时会被扣除的赠金。"),
      creditTitle: T("Credit nhận được theo tiền nạp", "Credit received by deposit", "按入金获得的赠金"),
      netTitle: T("Phí vàng còn lại nếu IB trả hết rebate cho khách", "Gold cost left if the IB passes the whole rebate back", "IB 全额返还返佣后的黄金成本"),
      depAxis: T("Nạp {v}", "Deposit {v}", "入金 {v}"),
      b7Title: T("TMGM hơn {rival} ở {n} chỉ số.", "TMGM beats {rival} on {n} measures.", "TMGM 在 {n} 项指标上胜过 {rival}。"),
      b7Note: T("Phần trăm TMGM hơn. Chỉ hiện chỉ số TMGM hơn.", "How much better TMGM is, in %. Wins only.", "TMGM 领先的百分比，仅显示领先项。"),
      mRebFx: T("Rebate FX", "FX rebate", "外汇返佣"),
      mRebGold: T("Rebate vàng", "Gold rebate", "黄金返佣"),
      mShare: T("Phần phí vàng về IB", "Gold cost share to IB", "黄金成本返给 IB 的比例"),
      mIncome: T("Thu nhập tháng", "Monthly income", "月收入"),
      mNetGold: T("Phí vàng ròng của khách", "Client's net gold cost", "客户黄金净成本"),
      ctaTitle: T("Muốn bảng tính theo số của bạn?", "Want the sheet with your numbers?", "想要按您的数据计算的表格吗？"),
      ctaText: T("Nhắn cho BDM. Mình gửi bảng tính bằng văn bản.", "Message your BDM. We'll send the calculation in writing.", "给 BDM 发消息，我们会以书面形式发送计算表。"),
      reply: T("Trả lời email", "Reply by email", "邮件回复"),
      mailSubject: T("Bảng tính TMGM so với {rival}", "TMGM vs {rival} calculation", "TMGM 对比 {rival} 计算表"),
      pdf: T("Tải PDF", "Save PDF", "保存 PDF"),
      copyLink: T("Copy link", "Copy link", "复制链接"),
      copied: T("Đã copy", "Copied", "已复制"),
      conds: T("Điều kiện và nguồn", "Conditions and sources", "条件与来源"),

      // B1 chips. {rival} = broker name.
      cRebFx: T("FX: {tm} so với {rv} USD/lot.", "FX: USD {tm} vs {rv} per lot.", "外汇：每手 {tm} 对 {rv} 美元。"),
      cRebGold: T("Vàng: {tm} so với {rv} USD/lot.", "Gold: USD {tm} vs {rv} per lot.", "黄金：每手 {tm} 对 {rv} 美元。"),
      cShare: T("Khách trả 1 USD, bạn nhận {tm}¢. {rival}: {rv}¢.", "Client pays $1, you keep {tm}¢. {rival}: {rv}¢.", "客户付 1 美元，您拿回 {tm} 美分。{rival}：{rv} 美分。"),
      cNetGold: T("Phí vàng ròng {tm} USD/lot. {rival}: {rv}.", "Net gold cost USD {tm}/lot. {rival}: {rv}.", "黄金净成本每手 {tm} 美元。{rival}：{rv}。"),
      cMib: T("KM MIB mỗi tháng. {rival}: không có.", "Monthly MIB rewards. {rival}: none.", "每月 MIB 奖励。{rival}：无。"),
      cSwap: T("Hoàn swap tới 50%. {rival}: 0.", "Up to 50% swap back. {rival}: 0.", "隔夜利息最高返还 50%。{rival}：0。"),
      cIbPay: T("Thưởng IB trả mỗi tháng. {rival}: {how}.", "IB rewards paid monthly. {rival}: {how}.", "IB 奖励按月发放。{rival}：{how}。"),
      cCredit: T("Credit 50% không mất, tới 10.000 USD. {rival}: {how}.", "50% credit, never lost, up to USD 10,000. {rival}: {how}.", "50% 赠金不会扣除，最高 1 万美元。{rival}：{how}。"),
      cPoints: T("Điểm thưởng ~1 USD/lot, đổi ra tiền. {rival}: {how}.", "Points worth ~USD 1/lot, paid as cash. {rival}: {how}.", "积分每手约 1 美元，可兑现金。{rival}：{how}。"),
      hLife: T("tính mốc trọn đời", "lifetime milestones", "终身里程碑"),
      hFirst2: T("chỉ 2 tháng đầu", "first 2 months only", "仅前 2 个月"),
      hNone: T("không có", "none", "无"),
      hLosable: T("{p}%, mất được khi lỗ", "{p}%, lost on losses", "{p}%，亏损时扣除"),
      hLower: T("{p}%, tới {m} USD", "{p}%, up to USD {m}", "{p}%，最高 {m} 美元"),
      hPointsLow: T("{v} USD/lot", "USD {v}/lot", "每手 {v} 美元"),
      hPointsCredit: T("đổi ra credit mất được", "paid as credit that can be lost", "兑换为可扣除的赠金"),

      // v3: promotions first, trading competition, rebate by account type
      kPromo: T("Loại KM cho IB", "Types of IB rewards", "IB 奖励种类"),
      kPromoD: T("Sàn khác nhiều nhất {b}", "Others: {b} at most", "其他平台最多 {b} 项"),
      kContest: T("Giải Trading Competition", "Trading Competition prizes", "交易大赛奖金"),
      kContestD: T("Còn {d} ngày đăng ký", "{d} days left to register", "报名剩 {d} 天"),
      fContest: T("Cuộc thi tài khoản thật", "Live trading competition", "真实账户交易大赛"),
      usdV: T("{v} USD", "USD {v}", "{v} 美元"),
      contestNone: T("Không thấy trong khảo sát", "Not in the survey", "调研中未见"),
      contestDemo: T("Chỉ thi demo", "Demo contest only", "仅模拟赛"),
      promoBars: T("KM tháng ở mức của bạn (USD)", "Monthly rewards at your numbers (USD)", "按您的数据计算的每月奖励（美元）"),
      promoBarsNote: T("TMGM: KM MIB và hoàn swap. Chỉ hiện sàn TMGM hơn.", "TMGM: MIB rewards plus swap rebate. Only brokers TMGM beats.", "TMGM：MIB 奖励加隔夜利息返还。仅显示 TMGM 领先的平台。"),

      cTitle: T("{v} USD giải thưởng. Khách bạn tham gia được.", "USD {v} in prizes. Your clients can join.", "奖金总额 {v} 美元，您的客户可参加。"),
      cNote: T("TMGM Trading Competition lần 13. Đăng ký tới {reg}.", "TMGM 13th Trading Competition. Register by {reg}.", "TMGM 第 13 届交易大赛，报名截至 {reg}。"),
      cPool: T("Tổng giải thưởng", "Total prize pool", "总奖金"),
      cElite: T("Giải nhất hạng Elite", "Elite tier, 1st prize", "精英组冠军"),
      cEliteD: T("Nạp từ 20.000 USD", "Deposit from USD 20,000", "入金 20,000 美元起"),
      cStd: T("Giải nhất mỗi nhóm thường", "1st prize, each standard group", "标准组各组冠军"),
      cStdD: T("{n} nhóm, nạp từ {sea} USD", "{n} groups, from USD {sea}", "{n} 个组别，入金 {sea} 美元起"),
      cWeekly: T("Giải tuần", "Weekly awards", "每周奖"),
      cWeeklyD: T("{n} người mỗi tuần", "{n} winners a week", "每周 {n} 名"),
      cMonthly: T("Giải tháng", "Monthly awards", "每月奖"),
      cMonthlyD: T("Tháng 11 vàng, tháng 12 crypto, tháng 1 FX", "Nov gold, Dec crypto, Jan FX", "11 月黄金、12 月加密货币、1 月外汇"),
      spStart: T("Bắt đầu", "Starts", "开始"),
      spReg: T("Đóng đăng ký", "Registration closes", "报名截止"),
      spEnd: T("Kết thúc", "Ends", "结束"),
      spToday: T("Hôm nay", "Today", "今天"),
      regLeft: T("Còn {d} ngày đăng ký.", "{d} days left to register.", "距报名截止还有 {d} 天。"),
      cDeposit: T("Nạp từ {sea} USD ở Đông Nam Á, {dep} USD nơi khác.", "Deposit from USD {sea} in South-East Asia, USD {dep} elsewhere.", "东南亚入金 {sea} 美元起，其他地区 {dep} 美元起。"),
      cRival: T("{rival}: {how}.", "{rival}: {how}.", "{rival}：{how}。"),
      cContest: T("Cuộc thi {v} USD. {rival}: {how}.", "USD {v} trading competition. {rival}: {how}.", "{v} 美元交易大赛。{rival}：{how}。"),
      hContestNone: T("không thấy trong khảo sát", "not in the survey", "调研中未见"),
      hContestDemo: T("chỉ thi demo", "demo contest only", "仅模拟赛"),
      cConds: [
        T("Không áp dụng tài khoản đăng ký ở Úc, Anh và tài khoản cent.", "Not open to accounts registered in Australia or the UK, or to cent accounts.", "不适用于在澳大利亚、英国注册的账户及美分账户。"),
        T("Cần ít nhất 10 ngày giao dịch. Mỗi 500 USD nạp cần 1 lot (Đông Nam Á: 0,6 lot mỗi 300 USD; Elite: 1,5 lot mỗi 1.000 USD).", "At least 10 trading days. 1 lot per USD 500 deposited (South-East Asia: 0.6 lot per USD 300; Elite: 1.5 lots per USD 1,000).", "至少 10 个交易日。每入金 500 美元需交易 1 手（东南亚：每 300 美元 0.6 手；精英组：每 1,000 美元 1.5 手）。"),
        T("Mỗi người nhận mỗi loại giải tuần tối đa 2 lần. Điều khoản TMGM bản tiếng Anh là bản chính.", "Each person can win each weekly award at most twice. The English TMGM terms prevail.", "每人每类周奖最多获得 2 次。以 TMGM 英文条款为准。"),
      ],

      rebTitle: T("TMGM trả cao hơn {rival} ở {n} loại tài khoản.", "TMGM pays more than {rival} on {n} account types.", "TMGM 在 {n} 类账户上返佣高于 {rival}。"),
      rebOnly: T("Thêm {m} loại chỉ TMGM có.", "Plus {m} only at TMGM.", "另有 {m} 类仅 TMGM 提供。"),
      rebOnlyAlone: T("{m} loại tài khoản chỉ TMGM có.", "{m} account types only at TMGM.", "{m} 类账户仅 TMGM 提供。"),
      rebNote: T("Rebate mỗi lot. Chỉ hiện ô TMGM trả cao hơn.", "Rebate per lot. Only cells where TMGM pays more.", "每手返佣，仅显示 TMGM 更高的项目。"),
      kRaw: T("ECN, có phí", "ECN, with fee", "ECN，收佣金"),
      kLow: T("Không phí, spread thấp", "No fee, low spread", "免佣，低点差"),
      kMid: T("Không phí, rebate vừa", "No fee, mid rebate", "免佣，中等返佣"),
      kStd: T("Tiêu chuẩn", "Standard", "标准"),
      kHigh: T("Rebate cao", "High rebate", "高返佣"),
      kindHead: T("Loại tài khoản", "Account type", "账户类型"),
      onlyTm: T("Chỉ TMGM", "Only at TMGM", "仅 TMGM"),
      noSuch: T("Không có", "None", "无"),
      q4Tag: T("Q4 · còn {d} ngày", "Q4 · {d} days left", "Q4 · 剩 {d} 天"),
      rebFine: T(
        "Edge: khách trả phí 7 USD/lot FX, 5 USD/lot vàng. Q4: rebate Edge tăng theo net deposit, tới 31/12/2026. “Chỉ TMGM” và “Không có”: theo khảo sát 7 sàn SEA.",
        "Edge: clients pay a fee of USD 7/lot FX, USD 5/lot gold. Q4: Edge rebates rise with net deposit, until 31 Dec 2026. “Only at TMGM” and “None”: from the survey of 7 SEA brokers.",
        "Edge：客户支付佣金，外汇每手 7 美元，黄金每手 5 美元。Q4：Edge 返佣随净入金提高，至 2026 年 12 月 31 日。“仅 TMGM”和“无”：依据东南亚 7 家平台调研。"
      ),
      pairsTitle: T("Cặp tài khoản TMGM trả cao hơn", "Account pairs where TMGM pays more", "TMGM 返佣更高的账户对比"),
      pairsSum: T("TMGM hơn ở {n} cặp. “Chỉ TMGM”: sàn đó không có loại này.", "TMGM pays more on {n} pairs. “Only at TMGM”: that broker has no such account.", "TMGM 在 {n} 组中返佣更高。“仅 TMGM”：该平台没有此类账户。"),

      // so-sanh/ inside the deck: locked data, hidden numbers (peek), back link, BDM contact
      back: T("Về slide So sánh", "Back to the Compare slide", "返回比较页"),
      lockedTitle: T("Trang này cần mã truy cập.", "This page needs an access code.", "此页面需要访问码。"),
      lockedText: T("Mở trang chính, nhập mã, rồi quay lại.", "Open the main page, enter your code, then come back.", "请先在主页输入访问码，再返回此页。"),
      peekTitle: T("Số KM MIB và rebate STD05 đang ẩn.", "MIB reward and STD05 rebate figures are hidden.", "MIB 奖励和 STD05 返佣数字已隐藏。"),
      peekText: T("Thanh TMGM vẫn cho thấy TMGM cao hơn. Nhập mã xem để thấy số.", "TMGM's bars still show it is higher. Enter the view code to see figures.", "TMGM 的柱条仍显示其更高。输入查看码即可看到数字。"),
      peekLabel: T("Mã xem", "View code", "查看码"),
      peekPlaceholder: T("Nhập mã xem", "Enter view code", "输入查看码"),
      peekSubmit: T("Xem số", "Show figures", "显示数字"),
      peekWrong: T("Mã chưa đúng. Liên hệ BDM để nhận mã.", "Wrong code. Ask your BDM for the code.", "查看码不正确，请联系 BDM 获取。"),
      peekShown: T("Đã hiện số.", "Figures shown.", "已显示数字。"),
      peekUnsupported: T("Trình duyệt này không kiểm tra được mã.", "This browser can't check the code.", "此浏览器无法验证查看码。"),
      hiddenVal: T("số đang ẩn", "figure hidden", "数字已隐藏"),
      higher: T("Cao hơn", "Higher", "更高"),
      b3WinHidden: T("Ở {lots} lot, TMGM trả nhiều hơn {rival}.", "At {lots} lots, TMGM pays more than {rival}.", "{lots} 手时，TMGM 付得比 {rival} 多。"),
      contactBdm: T("Nhắn BDM", "Message BDM", "联系 BDM"),
      ctaMsg: T("Chào anh/chị, em muốn nhận bảng tính TMGM so với {rival}.", "Hi, I'd like the TMGM vs {rival} calculation sheet.", "您好，我想要 TMGM 与 {rival} 的对比计算表。"),
      ctaAll: T("các sàn khác", "other brokers", "其他平台"),

      // v4: navigation, folds, chart words
      tocLabel: T("Mục lục trang", "On this page", "本页目录"),
      tocPromo: T("KM", "Rewards", "奖励"),
      tocContest: T("Cuộc thi", "Contest", "大赛"),
      tocReb: T("Rebate", "Rebate", "返佣"),
      tocShare: T("1 USD", "$1", "1 美元"),
      tocIncome: T("Thu nhập", "Income", "收入"),
      tocLong: T("Đường dài", "Long game", "长期"),
      tocClients: T("Khách", "Clients", "客户"),
      tocScore: T("Tổng kết", "Summary", "总结"),
      tocBrokers: T("Chọn sàn", "Brokers", "平台"),
      toTop: T("Lên đầu trang", "Back to top", "返回顶部"),
      pagerPrev: T("Trước", "Previous", "上一个"),
      pagerNext: T("Sau", "Next", "下一个"),
      showChart: T("Xem biểu đồ", "Show chart", "查看图表"),
      calcEdit: T("Đổi số liệu", "Change numbers", "修改数据"),
      calcSum: T("{fx} lot FX · {gold} lot vàng", "{fx} FX · {gold} gold lots", "外汇 {fx} 手 · 黄金 {gold} 手"),
      axisUsd: T("USD/tháng", "USD/month", "美元/月"),
      axisHidden: T("USD/tháng · số đang ẩn", "USD/month · figures hidden", "美元/月 · 数字已隐藏"),
      peekChip: T("Số ẩn · Nhập mã", "Hidden · Enter code", "已隐藏 · 输入查看码"),

      condMib: T("KM MIB: bảng 5 bậc chính thức, 1.300–20.000 USD/tháng, cần đạt cả net deposit và lot.", "MIB rewards: official 5-tier table, USD 1,300–20,000 a month, needs both net deposit and lots.", "MIB 奖励：官方 5 档表，每月 1,300–20,000 美元，需同时达到净入金和手数。"),
      condGeneral: [
        T("Số liệu là ước tính, cập nhật {date}. Spread thay đổi theo thị trường.", "Figures are estimates, updated {date}. Spreads move with the market.", "数据为估算值，更新于 {date}。点差随市场变化。"),
        T("TMGM: bảng rebate tháng 10/2026, tài khoản STD. Sàn khác: khảo sát 7 sàn SEA và nguồn công khai.", "TMGM: October 2026 rebate table, STD account. Others: survey of 7 SEA brokers and public sources.", "TMGM：2026 年 10 月返佣表，STD 账户。其他平台：东南亚 7 家平台调研及公开资料。"),
        T("Hoàn swap: 30/40/50% swap của khách trực tiếp khi net deposit trên 5.000/10.000/30.000 USD.", "Swap rebate: 30/40/50% of direct clients' swap when net deposit is over USD 5,000/10,000/30,000.", "隔夜利息返还：直客净入金超过 5,000/10,000/30,000 美元时返还 30%/40%/50%。"),
        T("Credit 50% và Q4 ECN có hạn đến 31/12/2026. KM có điều kiện riêng.", "50% credit and Q4 ECN run until 31 Dec 2026. Rewards have their own terms.", "50% 赠金和 Q4 ECN 至 2026 年 12 月 31 日。奖励另有条款。"),
      ],
      disclaimer: T(
        "Số liệu là ước tính: TMGM theo bảng rebate tháng 10/2026, các sàn khác theo khảo sát và nguồn công khai. Spread thay đổi, KM có điều kiện và thời hạn. Trang này không phải lời khuyên đầu tư.",
        "Figures are estimates: TMGM from its October 2026 rebate table, other brokers from a survey and public sources. Spreads change, rewards have terms and end dates. This page is not investment advice.",
        "数据为估算值：TMGM 依据 2026 年 10 月返佣表，其他平台依据调研和公开资料。点差会变化，奖励有条件和期限。本页面不构成投资建议。"
      ),
    },
  };

  if (typeof module !== "undefined" && module.exports) module.exports = DATA;
  else root.BID = DATA;
})(this);
