import T from './i18n.js';

Object.assign(T.ar, {
  voiceBack: '🔊 الصوت رجع', voiceRetry: '🔄 بنعيد توصيل الصوت...', micOn: '🎙️ المايك شغال', micOff: '🎙️ المايك اتقفل',
  micNone: 'مفيش ميكروفون في الجهاز', micUnsup: 'المتصفح ده مش بيدعم المايك', micDenied: 'المايك مقفول: اسمح للمتصفح بالميكروفون من إعدادات الموقع وجرّب تاني',
  onlineOff: 'اللعب أونلاين مش متظبط في النسخة دي (مفيش إعدادات سيرفر).', voiceRelayOn: 'الصوت: مع TURN', voiceRelayOff: 'الصوت: من غير TURN (ممكن ميشتغلش على شبكات الموبايل)', voiceOff: 'المايك مش متاح (مفيش TURN)',
  yourName: 'اسمك', defaultName: 'لاعب', setupTitle: 'إعدادات اللعبة', startNow: 'ابدأ', settingsT: 'الإعدادات', themeT: 'شكل الترابيزة', tilesT: 'ألوان القطع',
  soundT: 'المؤثرات الصوتية', lightT: 'الوضع الفاتح', langT: 'اللغة', installOff: 'اشتغل أوفلاين', hint: 'اختار ورقة منوّرة', pickEnd: 'اختار أي طرف تلعب عليه',
  pileTap: 'اضغط عشان تسحب', waitingFor: 'مستني', roomBoard: 'غرفة', copyLink: 'انسخ اللينك', vs: 'ضد', aboutT: 'عن اللعبة',
  statsEmpty: 'لسه مفيش لعب', winRate: 'نسبة الفوز', onlineHint: 'اللعب الأونلاين بيشتغل عن طريق سيرفر الغرف، والصوت بيستخدم WebRTC.',
  tutAgain: 'شرح اللعبة', closeT: 'قفل', leaveConfirm: 'تخرج من اللعبة؟', stay: 'كمّل', youWon: 'كسبت!', youLost: 'خسرت المرة دي', scoreT: 'النتيجة',
});
Object.assign(T.en, {
  voiceBack: '🔊 Voice reconnected', voiceRetry: '🔄 Reconnecting voice...', micOn: '🎙️ Mic on', micOff: '🎙️ Mic off',
  micNone: 'No microphone found', micUnsup: 'This browser has no mic support', micDenied: 'Mic blocked: allow microphone access in site settings and try again',
  onlineOff: 'Online play is not configured in this build (no server settings).', voiceRelayOn: 'Voice: TURN relay on', voiceRelayOff: 'Voice: no TURN (may fail on mobile networks)', voiceOff: 'Mic unavailable (no TURN)',
  yourName: 'Your name', defaultName: 'Player', setupTitle: 'Game setup', startNow: 'Start', settingsT: 'Settings', themeT: 'Table theme', tilesT: 'Tile colors',
  soundT: 'Sound effects', lightT: 'Light mode', langT: 'Language', installOff: 'Works offline', hint: 'Tap a glowing tile', pickEnd: 'Pick an end to play on',
  pileTap: 'Tap to draw', waitingFor: 'Waiting for', roomBoard: 'Room', copyLink: 'Copy link', vs: 'vs', aboutT: 'About',
  statsEmpty: 'No games yet', winRate: 'Win rate', onlineHint: 'Online play runs through the room server; voice uses WebRTC.',
  tutAgain: 'How to play', closeT: 'Close', leaveConfirm: 'Leave the game?', stay: 'Keep playing', youWon: 'You won!', youLost: 'You lost this one', scoreT: 'Score',
});
export const makeT = (lang) => (k) => (T[lang] && T[lang][k]) ?? T.en[k] ?? k;
export default T;
