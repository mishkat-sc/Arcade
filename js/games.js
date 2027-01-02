// The catalogue. To add a game: drop its file in games/, its gameplay in assets/ (images/, video/: id and id-tall for upright screens; sounds/id.js), and add one entry here.
// best(): the best score the game keeps on this device. stars: the scores of the second and third star, the same numbers as in the game itself.
// ring: one group of the logo, or two (a list) for a game that brings two energies together.
// tab: its word on the dial. core: the two colours of its particles (its shape is in js/reactor.js). ring: which rings of the Mishkat logo belong to it. finished(): reads the save the game already keeps.
const saved = key => { try { return JSON.parse(localStorage.getItem('mishkat-' + key)); } catch { return null; } };

const GAMES = [
  { id: 'solar', file: 'games/solar.html', color: '#ffaf3a', on: '#1c0f05', core: ['#ffd27a', '#ff6a1a'], ring: 'amber', move: 'turn',
    finished: () => !!saved('sunwave')?.done, best: () => saved('sunwave')?.best, stars: [35000, 75000],
    ar: { name: 'موجة الشمس', tab: 'الشمس', text: 'انطفأت المدينة، والليل يقترب. انطلق فوق الكثبان، واجمع طاقة ضوء الشمس قبل الغروب.' },
    en: { name: 'Sun Wave', tab: 'Sun', text: 'The city has gone dark and night is near. Surf over the dunes and gather the energy of sunlight before dusk.' } },
  { id: 'wind', file: 'games/wind.html', color: '#2fb2f0', on: '#04101f', core: ['#d9f1ff', '#1590df'], ring: 'blue', move: 'spin',
    finished: () => !!saved('wavewind')?.done, best: () => saved('wavewind')?.best, stars: [35000, 65000],
    ar: { name: 'طاقة الرياح', tab: 'الرياح', text: 'الرياح ما زالت تهب، لكن العاصفة أوقفت التوربينات. أصلحها، وحول الهواء إلى طاقة!' },
    en: { name: 'Wind Energy', tab: 'Wind', text: 'The wind is still blowing, but the storm stopped the turbines. Repair them and turn the air into energy!' } },
  { id: 'hydrogen', file: 'games/hydrogen.html', color: '#1d6fd0', on: '#ffffff', core: ['#ffffff', '#2f7fe6'], ring: 'deep', move: 'orbit',
    finished: () => saved('sharara2') > 0, best: () => saved('sharara2'), stars: [125001, 185001],
    ar: { name: 'وقود المستقبل', tab: 'الهيدروجين', text: 'في كل قطرة ماء وقود. اشطر الجزيئات، واجمع الهيدروجين، ثم أطلق صاروخك نحو الفضاء.' },
    en: { name: 'Fuel of the Future', tab: 'Hydrogen', text: 'There is fuel in every drop of water. Split the molecules, collect the hydrogen, then launch your rocket into space.' } },
  { id: 'geothermal', file: 'games/geothermal.html', color: '#f7682a', on: '#1a0703', core: ['#ff5a1c', '#ffdf9a'], ring: 'orange', move: 'rise',
    finished: () => saved('nabd2') > 0, best: () => saved('nabd2'), stars: [52001, 85001],
    ar: { name: 'رحلة إلى باطن الأرض', tab: 'باطن الأرض', text: 'في أعماق الأرض حرارة تكفي لتضيء مدينة. احفر إليها، وعد إلينا بالنور.' },
    en: { name: 'Journey into the Earth', tab: 'Earth', text: 'Deep in the Earth there is enough heat to light a city. Drill down to it and bring us back the light.' } },
  { id: 'race', file: 'games/race/index.html', color: '#f4f8ff', on: '#06142e', core: ['#ffd27a', '#2fb2f0'], ring: ['amber', 'blue'], move: 'race',
    finished: () => !!saved('race')?.done, best: () => saved('race')?.best, stars: [14000, 24000],
    ar: { name: 'سباق الشمس والرياح', tab: 'السباق', text: 'الشمس تتحدى الرياح! تسابق فوق الرمال والبحر، واجمع الطاقة، وأرسل العواصف لمنافسك.' },
    en: { name: 'Sun and Wind Race', tab: 'Race', text: 'The sun takes on the wind! Race over the sand and the sea, gather energy, and send storms to your rival.' } },
];

const TEXT = {
  ar: { title: 'أركيد مشكاة', lead: 'خمسة عوالم للطاقة، وأنت من يعيد النور.', note: '', pick: 'اختر الطاقة', hold: 'اضغط مطولا لتبدأ', more: 'استمر بالضغط', done: 'اكتملت', best: 'أفضل نتيجة', all: 'أعدت النور إلى العوالم الخمسة', sound: 'الصوت',
    home: 'كل الألعاب', loading: 'لحظات وتبدأ المغامرة', slow: 'الإنترنت بطيء، وما زال تحميل اللعبة مستمرا', failed: 'تعذر تحميل اللعبة. تأكد من الإنترنت، ثم اضغط «كل الألعاب» وحاول من جديد', lang: 'English', center: 'مركز مشكاة التفاعلي', still: 'هل ما زلت هنا؟', stay: 'نعم، أكمل اللعب', leave: s => `نعود إلى البداية بعد ${s > 2 ? s + (s > 10 ? " ثانية" : " ثوان") : s > 1 ? "ثانيتين" : "ثانية"}` },
  en: { title: 'Mishkat Arcade', lead: 'Five worlds of energy. You bring back the light.', note: '', pick: 'Choose an energy', hold: 'Press and hold to start', more: 'Keep holding', done: 'finished', best: 'Best score', all: 'You lit all five worlds', sound: 'Sound',
    home: 'All games', loading: 'The adventure starts in a moment', slow: 'The internet is slow. The game is still loading', failed: 'The game could not load. Check the internet, then press "All games" and try again', lang: 'عربي', center: 'Mishkat Interactive Center', still: 'Are you still there?', stay: 'Yes, keep playing', leave: s => `Back to the start in ${s} second${s === 1 ? '' : 's'}` },
};
