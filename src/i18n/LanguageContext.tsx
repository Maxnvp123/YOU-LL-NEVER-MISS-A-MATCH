import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode
} from 'react';

export type Language = 'en' | 'vi';

const STORAGE_KEY = 'ynmam_lang';

const DICTIONARY = {
  en: {
    ribbonTitle: 'ANFIELD FAN RATING PLATFORM • LIVERPOOL F.C.',
    ribbonSaved: (count: number) =>
      `Fan Stats vs. Real Stats • ${count} ${count === 1 ? 'match' : 'matches'} saved`,
    brandSubTag: 'COMMUNITY RATINGS',
    modeMatch: 'Match View',
    modeSeason: 'Season Summary',
    addMatch: 'Add Match',
    addMatchTitleAuth: 'Add new match & Real Stats',
    addMatchTitleAnon: 'Sign in to add a match',
    signOut: 'Sign Out',
    signIn: 'Sign In',
    langSwitchAria: 'Switch language',

    // App notices & toasts
    adminOnlyAdd: 'Only Admin accounts can add or edit matches.',
    adminOnlyEdit: 'Only Admin accounts can edit matches.',
    signedOutToast: 'Signed out.',
    signInToRateToast: 'Please sign in to rate players!',
    configEyebrow: 'SUPABASE CONFIGURATION',
    configTitle: 'Supabase environment variables missing',
    configDescPrefix: 'To connect the community database, create a',
    configDescMid: 'file from',
    configDescMid2: 'and set',
    configDescAnd: 'and',
    configDescSuffix: '(or configure GitHub Secrets when deploying to GitHub Pages).',
    loadingText: 'Loading matches & community ratings from Supabase...',
    errorEyebrow: 'SUPABASE CONNECTION ERROR',
    errorTitle: 'Unable to load data',
    errorDetails: 'Details:',
    retry: 'Retry',
    footerDesc:
      "Fan-powered Liverpool F.C. player rating hub • Fan Stats vs. Real Stats.",

    // Match Selector
    selectorEyebrow: 'COMMUNITY MATCH HISTORY',
    selectorTitle: 'Select a match to rate players & compare Real Stats',
    recentFormLabel: 'Last 5 matches:',
    recentFormTooltip: 'Last 5 matches form (left → right: oldest → newest)',
    emptyMatchesTitle: 'No matches found in the Supabase database yet.',
    emptyMatchesBody:
      'Sign in and click “Add Match” to enter Liverpool’s first match, starting lineup, and reference ratings from Sofascore / FotMob / WhoScored.',
    addFirstMatch: 'Add First Match',
    editMatchTooltip: 'Edit match & Real Stats',
    anfield: 'Anfield',
    away: 'Away',

    // Hero Banner
    heroEmptyTag: '● YNMAM • LIVERPOOL F.C. COMMUNITY HUB',
    heroEmptyTitle: 'Ready for the next match at Anfield',
    heroEmptySummary:
      'A fan-powered Liverpool player rating platform comparing community ratings directly against Sofascore, FotMob, and WhoScored stats.',
    heroHomeLabel: 'Anfield (Home)',
    heroAwayLabel: 'Away',
    heroFormation: 'Formation',
    editMatchBtn: 'Edit Match & Real Stats',
    homeSide: 'Home Side',
    awaySide: 'Away Side',
    fullTime: 'FULL TIME',
    fanMotm: 'Fan MOTM',
    noneYet: 'None yet',
    votesSuffix: 'votes',
    beFirstToRate: 'Be the first to rate',
    squadFanAvg: 'Squad Fan Avg',
    votesThisMatch: 'fan ratings this match',
    squadRealAvg: 'Squad Real Avg',
    deltaCaptionLong: 'Fan vs. Real Stats difference',
    attackingContrib: 'Attacking Output',
    playersFeatured: 'Liverpool players featured',
    seasonOverviewTag: (count: number) =>
      `● SEASON OVERVIEW • ${count} ${count === 1 ? 'MATCH' : 'MATCHES'}`,
    seasonSourceTag: '100% community & Real Stats data',
    seasonSubtitle: 'Aggregated season record',
    goalDiff: 'GOAL DIFFERENCE',
    totalVotes: 'total votes',
    seasonSummaryText: (count: number) =>
      `Comparing Kopites community ratings with Sofascore / FotMob / WhoScored reference stats across ${count} ${
        count === 1 ? 'match' : 'matches'
      }, including 5-match player form.`,
    topFanPlayer: 'Highest Fan-Rated Player',
    avgShort: 'Avg',
    noVotesYet: 'No votes yet',
    seasonFanAvg: 'Season Fan Avg',
    totalRatingsLabel: 'total community ratings',
    seasonRealAvg: 'Season Real Avg',
    deltaFormula: 'Delta = Fan - Real Stats',
    totalGoalsAssists: 'Total Goals / Assists',
    playersAppeared: 'players appeared',

    // Dual Stats Section
    dualEyebrow: '2-COLUMN SIDE-BY-SIDE COMPARISON • CLEAN & FAST TO SCAN',
    dualTitleMatch: (isHome: boolean, opp: string) =>
      `Fan Stats vs. Real Stats — ${isHome ? 'vs' : '@'} ${opp}`,
    dualTitleSeason: 'Season Summary: Fan Stats vs. Real Stats',
    searchPlaceholder: 'Search name or #...',
    sortLabel: 'Sort by:',
    sortFanAvg: 'Highest Fan Rating',
    sortRealRating: 'Highest Real Rating',
    sortDelta: 'Delta (Fan - Real)',
    sortGoals: 'Goals (G)',
    sortAssists: 'Assists (A)',
    sortMinutes: 'Minutes Played',
    fanColTitle: 'FAN STATS • COMMUNITY',
    fanColVotes: (n: number) => `${n} ${n === 1 ? 'vote' : 'votes'}`,
    fanColAvgLabel: 'Community Avg Rating',
    fanColTopLabel: 'Highest Fan-Rated',
    fanColMotmScore: 'Fan MOTM Score',
    quotesTitle: 'Highlighted Fan Comments',
    quotesEmpty:
      'No comments yet. Click Rate on any player row to leave a quick 1-line note!',
    realColTitle: 'REAL STATS • EXPERTS',
    noSource: 'No source',
    realColAvgLabel: 'Expert Avg Rating',
    realColGALabel: 'Goals / Assists',
    realColMinsLabel: 'Total Minutes',
    realTopLabel: 'Top Rated by Reference Source',
    realTopEmpty: 'No reference rating recorded for this match yet.',
    posAll: 'All',
    posGK: 'Goalkeepers (GK)',
    posDEF: 'Defenders (DEF)',
    posMID: 'Midfielders (MID)',
    posFWD: 'Forwards (FWD)',
    mobileTabBoth: 'Compare',
    mobileTabFan: 'Fan Stats',
    mobileTabReal: 'Real Stats',
    colHeaderFan: 'LEFT COLUMN — FAN STATS (Community & Quick Rating)',
    colHeaderDelta: 'DELTA',
    colHeaderReal: 'RIGHT COLUMN — REAL STATS (Source, G/A, Minutes, Form)',
    noMatchingPlayers: 'No players matched your current filter.',
    starter: 'Starter',
    sub: 'Sub',
    noVotesShort: 'No votes yet',
    yourRating: (r: string) => `Your rating: ${r}`,
    rateQuickBtn: 'Rate',
    noPlayerCommentMatch: 'No fan comments for this player yet.',
    wonMotmTimes: (n: number) => `Fan MOTM ${n} ${n === 1 ? 'time' : 'times'} this season.`,
    noHighlightedNotes: 'No highlighted comments yet.',
    deltaHigher: (d: string) => `Fans rated +${d} higher than experts`,
    deltaLower: (d: string) => `Fans rated ${d} harsher than experts`,
    deltaEqual: 'Fans and experts gave the exact same rating',
    deltaNeedBoth: 'Needs both Fan and Real ratings to compute Delta',
    appsMinsUnit: (apps: number, mins: number) => `${apps} apps • ${mins}'`,
    appsMinsLabel: 'Apps / Mins',
    minsLabel: 'Mins',
    recent5Form: 'Last 5 matches:',
    fanLabelShort: 'Fan',
    realLabelShort: 'Real',

    // Auth Modal
    authEyebrow: 'KOPITES COMMUNITY ACCOUNT',
    authTitleLogin: 'Sign in to YNMAM',
    authTitleRegister: 'Create a new account',
    authTabLogin: 'Sign In',
    authTabRegister: 'Sign Up',
    authDisplayName: 'Display Name',
    authDisplayNamePh: 'e.g. Kopite Saigon',
    authEmail: 'Email',
    authPassword: 'Password',
    authPasswordPh: 'Minimum 6 characters',
    authErrMissing: 'Please enter both email and password.',
    authErrNameLen: 'Display name must be at least 2 characters.',
    authWelcomeToast: 'Signed in! Welcome back, Kopite.',
    authConfirmEmailInfo:
      'Sign up successful! Please check your email inbox to confirm your account before signing in.',
    authSignupSuccessToast: (name: string) => `Welcome ${name} to YNMAM!`,
    cancel: 'Cancel',
    processing: 'Processing...',
    createAccount: 'Create Account',
    close: 'Close',

    // Rate Player Modal
    rateCurrentFanAvg: 'Current Fan Avg:',
    rateRealStats: 'Real Stats:',
    rateYourScore: 'Your Rating (1.0 – 10.0)',
    rateCommentLabel: 'Short 1-line note (optional)',
    rateCommentPh: 'e.g. Relentless pressing and a world-class assist!',
    rateDeleteBtn: 'Remove Rating',
    rateUpdateBtn: 'Update Rating',
    rateSubmitBtn: 'Submit Rating',
    saving: 'Saving...',
    rateSavedToast: (val: string, name: string) => `Saved ${val} rating for ${name}!`,
    rateDeletedToast: (name: string) => `Removed your rating for ${name}.`,

    // Match Form Modal
    mfEyebrowEdit: 'UPDATE MATCH & REAL STATS',
    mfEyebrowAdd: 'ADD NEW MATCH',
    mfTitleEdit: (isHome: boolean, opp: string) =>
      `Edit: ${isHome ? 'LFC vs' : ''} ${opp}`,
    mfTitleAdd: 'Enter Match Details & Reference Stats',
    mfSec1: '1. Match Information',
    mfOpponent: 'Opponent',
    mfOpponentPh: 'e.g. Arsenal, Real Madrid...',
    mfOppShort: 'Short Code (2–5 chars)',
    mfComp: 'Competition',
    mfDate: 'Match Date',
    mfVenue: 'Venue',
    mfHome: 'Home (Anfield)',
    mfAway: 'Away',
    mfLfcScore: 'Liverpool Goals',
    mfOppScore: 'Opponent Goals',
    mfFormation: 'Formation',
    mfSummary: 'Short Summary (optional)',
    mfSummaryPh: 'Key post-match highlights...',
    mfSec2: (n: number) => `2. Lineup & Real Stats (${n} players selected)`,
    mfSec2Hint:
      'Select players who featured and enter reference ratings from Sofascore / FotMob / WhoScored.',
    mfDefaultSource: 'Default source:',
    mfAddPlayerBtn: 'Add New Player',
    mfShirtNum: 'Shirt #',
    mfFullName: 'Full Name',
    mfShortName: 'Short Name',
    mfLine: 'Position',
    mfRoleLabel: 'Specific Role',
    mfSavePlayer: 'Save Player to Squad',
    mfThSelect: 'Pick',
    mfThPlayer: 'Player',
    mfThRole: 'Role',
    mfThMins: 'Mins',
    mfThRating: 'Real Rating (1–10)',
    mfThSource: 'Source',
    mfDeleteMatch: 'Delete Match',
    mfConfirmDelete: (opp: string) =>
      `Delete match Liverpool vs ${opp}? All fan ratings and stats for this match will also be removed.`,
    mfSaveChanges: 'Save Match Changes',
    mfCreateMatch: 'Create Match & Save Real Stats',
    mfErrNewPlayer: 'Please enter a valid shirt number (1-99) and player name.',
    mfErrNewPlayerFail: 'Could not add new player.',
    mfAddedPlayerToast: (num: number, name: string) => `Added player #${num} ${name}!`,
    mfErrOpponent: 'Please enter the opponent name.',
    mfErrLineup: 'Please select at least 1 Liverpool player who featured.',
    mfErrRatingRange: 'Real Stats rating must be between 1.0 and 10.0.',
    mfErrCreateMatch: 'Could not create match.',
    mfUpdatedToast: (opp: string) => `Updated match vs ${opp} & Real Stats!`,
    mfCreatedToast: (opp: string) => `Added match vs ${opp} successfully!`,
    mfDeletedToast: (opp: string) => `Deleted match vs ${opp}.`
  },

  vi: {
    ribbonTitle: 'ANFIELD FAN RATING PLATFORM • LIVERPOOL F.C.',
    ribbonSaved: (count: number) => `Fan Stats vs. Real Stats • ${count} trận đã lưu`,
    brandSubTag: 'COMMUNITY RATINGS',
    modeMatch: 'Chi tiết trận đấu',
    modeSeason: 'Tổng quan mùa giải',
    addMatch: 'Thêm trận đấu',
    addMatchTitleAuth: 'Thêm trận đấu & Real Stats mới',
    addMatchTitleAnon: 'Đăng nhập để thêm trận đấu',
    signOut: 'Đăng xuất',
    signIn: 'Đăng nhập',
    langSwitchAria: 'Chuyển đổi ngôn ngữ',

    // App notices & toasts
    adminOnlyAdd: 'Chỉ tài khoản Admin mới có quyền thêm hoặc sửa trận đấu.',
    adminOnlyEdit: 'Chỉ tài khoản Admin mới có quyền chỉnh sửa trận đấu.',
    signedOutToast: 'Đã đăng xuất.',
    signInToRateToast: 'Vui lòng đăng nhập để chấm điểm cầu thủ!',
    configEyebrow: 'CẤU HÌNH SUPABASE',
    configTitle: 'Chưa tìm thấy biến môi trường Supabase',
    configDescPrefix: 'Để kết nối cơ sở dữ liệu cộng đồng, hãy tạo file',
    configDescMid: 'từ',
    configDescMid2: 'và điền',
    configDescAnd: 'cùng',
    configDescSuffix: '(hoặc thiết lập GitHub Secrets khi deploy lên GitHub Pages).',
    loadingText: 'Đang tải dữ liệu trận đấu & đánh giá từ Supabase...',
    errorEyebrow: 'LỖI KẾT NỐI SUPABASE',
    errorTitle: 'Không thể tải dữ liệu',
    errorDetails: 'Chi tiết:',
    retry: 'Thử lại',
    footerDesc:
      'Nền tảng chấm điểm cầu thủ Liverpool F.C. bởi cộng đồng Kopites • Fan Stats vs. Real Stats.',

    // Match Selector
    selectorEyebrow: 'LỊCH SỬ TRẬN ĐẤU CỘNG ĐỒNG',
    selectorTitle: 'Chọn trận đấu để chấm điểm cầu thủ & đối chiếu Real Stats',
    recentFormLabel: '5 trận gần nhất:',
    recentFormTooltip: 'Phong độ 5 trận gần nhất (trái → phải: cũ → mới)',
    emptyMatchesTitle: 'Chưa có trận đấu nào trong cơ sở dữ liệu Supabase.',
    emptyMatchesBody:
      'Hãy đăng nhập và nhấn “Thêm trận đấu” để nhập trận Liverpool đầu tiên, đội hình ra sân và điểm tham khảo từ Sofascore / FotMob / WhoScored.',
    addFirstMatch: 'Thêm trận đấu đầu tiên',
    editMatchTooltip: 'Sửa trận đấu & Real Stats',
    anfield: 'Anfield',
    away: 'Sân khách',

    // Hero Banner
    heroEmptyTag: '● YNMAM • LIVERPOOL F.C. COMMUNITY HUB',
    heroEmptyTitle: 'Sẵn sàng cho trận đấu tiếp theo tại Anfield',
    heroEmptySummary:
      'Nền tảng đánh giá cầu thủ Liverpool dựa trên cộng đồng người hâm mộ, đối chiếu trực tiếp với chỉ số thực tế từ Sofascore, FotMob và WhoScored.',
    heroHomeLabel: 'Anfield (Sân nhà)',
    heroAwayLabel: 'Sân khách',
    heroFormation: 'Sơ đồ',
    editMatchBtn: 'Chỉnh sửa trận & Real Stats',
    homeSide: 'Đội nhà',
    awaySide: 'Đội khách',
    fullTime: 'KẾT QUẢ CHUNG CUỘC',
    fanMotm: 'Fan MOTM',
    noneYet: 'Chưa có',
    votesSuffix: 'lượt',
    beFirstToRate: 'Hãy là người chấm đầu tiên',
    squadFanAvg: 'Điểm TB Cộng đồng (Fan)',
    votesThisMatch: 'lượt đánh giá trận này',
    squadRealAvg: 'Điểm TB Chuyên môn (Real)',
    deltaCaptionLong: 'Chênh lệch Fan vs. Real Stats',
    attackingContrib: 'Đóng góp tấn công',
    playersFeatured: 'cầu thủ Liverpool ra sân',
    seasonOverviewTag: (count: number) => `● TỔNG QUAN MÙA GIẢI • ${count} TRẬN ĐẤU`,
    seasonSourceTag: 'Dữ liệu thực tế 100% từ cộng đồng & Real Stats',
    seasonSubtitle: 'Thành tích tổng hợp toàn mùa',
    goalDiff: 'HIỆU SỐ BÀN THẮNG',
    totalVotes: 'tổng lượt chấm',
    seasonSummaryText: (count: number) =>
      `So sánh góc nhìn cộng đồng Kopites với điểm tham khảo từ Sofascore / FotMob / WhoScored qua ${count} trận đấu, kèm phong độ 5 trận gần nhất của từng cầu thủ.`,
    topFanPlayer: 'Cầu thủ được Fan chấm cao nhất',
    avgShort: 'TB',
    noVotesYet: 'Chưa có lượt chấm',
    seasonFanAvg: 'Điểm TB Fan toàn mùa',
    totalRatingsLabel: 'tổng lượt đánh giá',
    seasonRealAvg: 'Điểm TB Real toàn mùa',
    deltaFormula: 'Delta = Fan - Real Stats',
    totalGoalsAssists: 'Tổng Bàn thắng / Kiến tạo',
    playersAppeared: 'cầu thủ đã ra sân',

    // Dual Stats Section
    dualEyebrow: 'SO SÁNH TRỰC DIỆN 2 CỘT • TỐI GIẢN & DỄ ĐỌC',
    dualTitleMatch: (isHome: boolean, opp: string) =>
      `Fan Stats vs. Real Stats — ${isHome ? 'vs' : '@'} ${opp}`,
    dualTitleSeason: 'Tổng hợp Mùa giải: Fan Stats vs. Real Stats',
    searchPlaceholder: 'Tìm tên hoặc số áo...',
    sortLabel: 'Sắp xếp:',
    sortFanAvg: 'Điểm Fan cao nhất',
    sortRealRating: 'Điểm Real cao nhất',
    sortDelta: 'Chênh lệch (Delta)',
    sortGoals: 'Bàn thắng (G)',
    sortAssists: 'Kiến tạo (A)',
    sortMinutes: 'Số phút thi đấu',
    fanColTitle: 'FAN STATS • CỘNG ĐỒNG',
    fanColVotes: (n: number) => `${n} lượt đánh giá`,
    fanColAvgLabel: 'Điểm TB cộng đồng',
    fanColTopLabel: 'Fan chấm cao nhất',
    fanColMotmScore: 'Điểm Fan MOTM',
    quotesTitle: 'Nhận xét nổi bật từ người hâm mộ',
    quotesEmpty:
      'Chưa có nhận xét nào. Hãy bấm Chấm điểm ở dòng cầu thủ để để lại đánh giá 1 dòng!',
    realColTitle: 'REAL STATS • CHUYÊN MÔN',
    noSource: 'Chưa có nguồn',
    realColAvgLabel: 'Điểm TB chuyên môn',
    realColGALabel: 'Bàn thắng / Kiến tạo',
    realColMinsLabel: 'Tổng phút thi đấu',
    realTopLabel: 'Cao điểm nhất theo nguồn tham khảo',
    realTopEmpty: 'Chưa có điểm tham khảo cho trận này.',
    posAll: 'Tất cả',
    posGK: 'Thủ môn (GK)',
    posDEF: 'Hậu vệ (DEF)',
    posMID: 'Tiền vệ (MID)',
    posFWD: 'Tiền đạo (FWD)',
    mobileTabBoth: 'So sánh',
    mobileTabFan: 'Fan Stats',
    mobileTabReal: 'Real Stats',
    colHeaderFan: 'CỘT TRÁI — FAN STATS (Cộng đồng & Chấm điểm nhanh)',
    colHeaderDelta: 'DELTA',
    colHeaderReal: 'CỘT PHẢI — REAL STATS (Nguồn tham khảo, G/A, Phút, Phong độ)',
    noMatchingPlayers: 'Không tìm thấy cầu thủ phù hợp với bộ lọc hiện tại.',
    starter: 'Đá chính',
    sub: 'Dự bị',
    noVotesShort: 'Chưa có lượt chấm',
    yourRating: (r: string) => `Điểm của bạn: ${r}`,
    rateQuickBtn: 'Chấm điểm',
    noPlayerCommentMatch: 'Chưa có bình luận cho cầu thủ này.',
    wonMotmTimes: (n: number) => `Đạt Fan MOTM ${n} lần trong mùa.`,
    noHighlightedNotes: 'Chưa có nhận xét nổi bật.',
    deltaHigher: (d: string) => `Fan chấm cao hơn chuyên môn +${d}`,
    deltaLower: (d: string) => `Fan chấm khắt khe hơn chuyên môn ${d}`,
    deltaEqual: 'Fan và chuyên môn chấm bằng điểm nhau',
    deltaNeedBoth: 'Cần cả điểm Fan và điểm Real để tính chênh lệch',
    appsMinsUnit: (apps: number, mins: number) => `${apps}T • ${mins}'`,
    appsMinsLabel: 'Trận/Phút',
    minsLabel: 'Phút',
    recent5Form: '5 trận gần nhất:',
    fanLabelShort: 'Fan',
    realLabelShort: 'Real',

    // Auth Modal
    authEyebrow: 'TÀI KHOẢN CỘNG ĐỒNG KOPITES',
    authTitleLogin: 'Đăng nhập YNMAM',
    authTitleRegister: 'Đăng ký tài khoản mới',
    authTabLogin: 'Đăng nhập',
    authTabRegister: 'Đăng ký',
    authDisplayName: 'Tên hiển thị',
    authDisplayNamePh: 'Ví dụ: Kopite Saigon',
    authEmail: 'Email',
    authPassword: 'Mật khẩu',
    authPasswordPh: 'Tối thiểu 6 ký tự',
    authErrMissing: 'Vui lòng nhập đầy đủ email và mật khẩu.',
    authErrNameLen: 'Tên hiển thị cần tối thiểu 2 ký tự.',
    authWelcomeToast: 'Đăng nhập thành công! Chào mừng Kopite.',
    authConfirmEmailInfo:
      'Đăng ký thành công! Vui lòng kiểm tra hộp thư email để xác nhận tài khoản trước khi đăng nhập.',
    authSignupSuccessToast: (name: string) => `Chào mừng ${name} gia nhập YNMAM!`,
    cancel: 'Hủy',
    processing: 'Đang xử lý...',
    createAccount: 'Tạo tài khoản',
    close: 'Đóng',

    // Rate Player Modal
    rateCurrentFanAvg: 'Fan TB hiện tại:',
    rateRealStats: 'Real Stats:',
    rateYourScore: 'Điểm của bạn (1.0 – 10.0)',
    rateCommentLabel: 'Ghi chú ngắn 1 dòng (tùy chọn)',
    rateCommentPh: 'Ví dụ: Pressing không biết mệt, kiến tạo quá đẳng cấp!',
    rateDeleteBtn: 'Xóa điểm',
    rateUpdateBtn: 'Cập nhật điểm',
    rateSubmitBtn: 'Gửi đánh giá',
    saving: 'Đang lưu...',
    rateSavedToast: (val: string, name: string) =>
      `Đã lưu điểm ${val} cho ${name}!`,
    rateDeletedToast: (name: string) => `Đã xóa đánh giá của bạn cho ${name}.`,

    // Match Form Modal
    mfEyebrowEdit: 'CẬP NHẬT TRẬN ĐẤU & REAL STATS',
    mfEyebrowAdd: 'THÊM TRẬN ĐẤU MỚI',
    mfTitleEdit: (isHome: boolean, opp: string) =>
      `Chỉnh sửa: ${isHome ? 'LFC vs' : ''} ${opp}`,
    mfTitleAdd: 'Nhập thông tin trận đấu & Chỉ số thực tế',
    mfSec1: '1. Thông tin trận đấu',
    mfOpponent: 'Đối thủ',
    mfOpponentPh: 'VD: Arsenal, Real Madrid...',
    mfOppShort: 'Viết tắt (2–5 ký tự)',
    mfComp: 'Đấu trường',
    mfDate: 'Ngày thi đấu',
    mfVenue: 'Sân thi đấu',
    mfHome: 'Sân nhà (Anfield)',
    mfAway: 'Sân khách (Away)',
    mfLfcScore: 'Bàn thắng Liverpool',
    mfOppScore: 'Bàn thắng Đối thủ',
    mfFormation: 'Sơ đồ chiến thuật',
    mfSummary: 'Tóm tắt ngắn (tùy chọn)',
    mfSummaryPh: 'Diễn biến chính sau trận...',
    mfSec2: (n: number) =>
      `2. Đội hình ra sân & Chỉ số Real Stats (${n} cầu thủ đã chọn)`,
    mfSec2Hint:
      'Tích chọn các cầu thủ đã thi đấu và nhập điểm tham khảo từ Sofascore / FotMob / WhoScored.',
    mfDefaultSource: 'Nguồn mặc định:',
    mfAddPlayerBtn: 'Thêm cầu thủ mới',
    mfShirtNum: 'Số áo',
    mfFullName: 'Tên đầy đủ',
    mfShortName: 'Tên ngắn',
    mfLine: 'Tuyến',
    mfRoleLabel: 'Vị trí cụ thể',
    mfSavePlayer: 'Lưu cầu thủ vào danh sách',
    mfThSelect: 'Chọn',
    mfThPlayer: 'Cầu thủ',
    mfThRole: 'Vai trò',
    mfThMins: 'Phút',
    mfThRating: 'Điểm Real (1–10)',
    mfThSource: 'Nguồn',
    mfDeleteMatch: 'Xóa trận đấu',
    mfConfirmDelete: (opp: string) =>
      `Xóa trận Liverpool vs ${opp}? Mọi lượt chấm và thống kê của trận này cũng sẽ bị xóa.`,
    mfSaveChanges: 'Lưu thay đổi trận đấu',
    mfCreateMatch: 'Tạo trận đấu & Lưu Real Stats',
    mfErrNewPlayer: 'Vui lòng nhập số áo (1-99) và tên cầu thủ mới.',
    mfErrNewPlayerFail: 'Không thể thêm cầu thủ mới.',
    mfAddedPlayerToast: (num: number, name: string) =>
      `Đã thêm cầu thủ #${num} ${name}!`,
    mfErrOpponent: 'Vui lòng nhập tên đối thủ.',
    mfErrLineup: 'Hãy chọn ít nhất 1 cầu thủ Liverpool ra sân trong trận đấu.',
    mfErrRatingRange: 'Điểm Real Stats phải nằm trong khoảng 1.0 đến 10.0.',
    mfErrCreateMatch: 'Không thể tạo trận đấu.',
    mfUpdatedToast: (opp: string) => `Đã cập nhật trận vs ${opp} & Real Stats!`,
    mfCreatedToast: (opp: string) => `Đã thêm trận vs ${opp} thành công!`,
    mfDeletedToast: (opp: string) => `Đã xóa trận vs ${opp}.`
  }
} as const;

export type TranslationDict = (typeof DICTIONARY)['en'];

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: TranslationDict;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function getInitialLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'vi') return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(getInitialLanguage);

  const setLang = (next: Language) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        t: DICTIONARY[lang] as unknown as TranslationDict
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}
