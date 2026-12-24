// 단계별 낱말. 낱말을 바꾸거나 더하려면 이 파일만 고치면 된다.
// 한글 단계가 먼저, 영어 단계가 뒤에 있다.
const w = (word, pic) => ({ id: word, word, pic });
const spell = (word, pic, wrong) => ({ id: word, word, pic, wrong });
const say = (sentence, word, pic) => ({ id: sentence, word, pic, sentence });

/** 문장 속 빈칸에 바른 말을 고르고 쓰는 문제. tip 은 맞힌 뒤에 보여 주는 설명 */
const pick = (sentence, word, pic, wrong, tip) => ({ id: sentence, sentence, word, pic, wrong, tip });

const small = { cols: 2, rows: 2, every: true };
const large = { cols: 4, rows: 3, every: false };

const KOREAN = [
  {
    num: 1, group: '쉬움', name: '받침 없는 낱말', sample: '오리', steps: ['meet', 'trace'], puzzle: small,
    items: [
      w('오리', '🦆'), w('나비', '🦋'), w('나무', '🌳'), w('포도', '🍇'), w('여우', '🦊'),
      w('토끼', '🐰'), w('바나나', '🍌'), w('토마토', '🍅'), w('사과', '🍎'), w('돼지', '🐷'),
    ],
  },
  {
    num: 2, group: '쉬움', name: '받침 있는 낱말', sample: '구름', steps: ['meet', 'trace'], puzzle: { cols: 3, rows: 2, every: true },
    items: [
      w('곰', '🐻'), w('별', '⭐'), w('달', '🌙'), w('구름', '☁️'), w('기린', '🦒'),
      w('수박', '🍉'), w('우산', '☂️'), w('가방', '🎒'), w('연필', '✏️'), w('딸기', '🍓'),
    ],
  },
  {
    num: 3, group: '보통', name: '긴 낱말', sample: '무지개', steps: ['meet', 'build', 'write'], puzzle: { cols: 3, rows: 3, every: false },
    items: [
      w('비행기', '✈️'), w('자전거', '🚲'), w('무지개', '🌈'), w('눈사람', '⛄'), w('호랑이', '🐯'),
      w('거북이', '🐢'), w('소방차', '🚒'), w('해바라기', '🌻'), w('고슴도치', '🦔'), w('아이스크림', '🍦'),
    ],
  },
  {
    num: 4, group: '보통', name: '헷갈리는 글자', sample: '숟가락', steps: ['choose', 'write'], puzzle: large,
    items: [
      spell('꽃', '🌸', ['꼳', '꼿']), spell('악어', '🐊', ['아거', '악거']),
      spell('문어', '🐙', ['무너', '문너']), spell('닭', '🐔', ['닥', '닦']),
      spell('숟가락', '🥄', ['숫가락', '숟까락']), spell('젓가락', '🥢', ['젇가락', '젓까락']),
      spell('낚시', '🎣', ['낙시', '낛시']), spell('찌개', '🍲', ['찌게', '찌계']),
      spell('무릎', '🦵', ['무릅', '물읍']), spell('설거지', '🧽', ['설겆이', '설걷이']),
    ],
  },
  {
    num: 5, group: '보통', name: '문장', sample: '책을 읽어요', steps: ['order', 'write', 'read'], puzzle: large,
    items: [
      say('나비가 꽃에 앉았어요.', '앉았어요', '🦋'), say('아빠와 책을 읽었어요.', '읽었어요', '📖'),
      say('밤하늘에 별이 많아요.', '많아요', '⭐'), say('비가 와서 우산을 썼어요.', '썼어요', '☔'),
      say('친구와 같이 놀았어요.', '같이', '🤝'), say('강아지가 공을 쫓아가요.', '쫓아가요', '🐶'),
      say('따뜻한 물에 손을 씻어요.', '씻어요', '🧼'), say('동생과 떡볶이를 먹었어요.', '떡볶이', '😋'),
      say('할머니께 편지를 보냈어요.', '할머니께', '✉️'), say('눈이 와서 길이 하얘요.', '하얘요', '❄️'),
    ],
  },
  {
    num: 6, group: '어려움', name: '쌍자음과 된소리', sample: '깍두기', steps: ['choose', 'write', 'read'], puzzle: large,
    items: [
      pick('아침에 학교에 가요.', '학교', '🏫', ['학꾜', '하꾜'], '소리는 [학꾜], 글자는 ‘학교’예요.'),
      pick('뜨거운 국수를 먹어요.', '국수', '🍜', ['국쑤', '굮수'], '소리는 [국쑤], 글자는 ‘국수’예요.'),
      pick('손가락에 반지를 껴요.', '손가락', '💍', ['손까락', '솓가락'], '소리는 [손까락], 글자는 ‘손가락’이에요.'),
      pick('거울을 보며 눈썹을 그려요.', '눈썹', '🖌️', ['눈섭', '눈썻'], '‘눈썹’은 소리 나는 대로 쌍시옷(ㅆ)을 써요.'),
      pick('매운 깍두기를 먹었어요.', '깍두기', '🌶️', ['깍뚜기', '깎두기'], '소리는 [깍뚜기], 글자는 ‘깍두기’예요.'),
      pick('달걀로 볶음밥을 만들어요.', '볶음밥', '🍳', ['복음밥', '보끔밥'], '‘볶다’에서 온 말이라 쌍기역(ㄲ) 받침을 써요.'),
      pick('자고 일어나니 눈곱이 꼈어요.', '눈곱', '👁️', ['눈꼽', '눈꼿'], '소리는 [눈꼽], 글자는 ‘눈곱’이에요.'),
      pick('꽃을 함부로 꺾으면 안 돼요.', '꺾으면', '🌼', ['꺽으면', '꺼끄면'], '‘꺾다’는 쌍기역(ㄲ) 받침을 써요.'),
      pick('비누로 손을 깨끗이 씻어요.', '깨끗이', '🧼', ['깨끗히', '깨끄시'], '[깨끄시]로 소리 나니까 ‘히’가 아니라 ‘이’를 써요.'),
      pick('내일 또 놀러 올게요.', '올게요', '👋', ['올께요', '올개요'], '소리는 [올께요], 글자는 ‘올게요’예요.'),
    ],
  },
  {
    num: 7, group: '어려움', name: '겹받침', sample: '여덟', steps: ['choose', 'write', 'read'], puzzle: large,
    items: [
      pick('마당에서 흙을 만졌어요.', '흙', '🌱', ['흑', '흟'], 'ㄹ과 ㄱ이 함께 있는 받침 ㄺ이에요. ‘흙을’은 [흘글]로 읽어요.'),
      pick('사탕이 여덟 개 있어요.', '여덟', '🍬', ['여덜', '여덞'], '소리는 [여덜], 받침은 ㄼ이에요.'),
      pick('이 장난감은 값이 비싸요.', '값', '💰', ['갑', '갚'], 'ㅂ과 ㅅ이 함께 있는 받침 ㅄ이에요. ‘값이’는 [갑씨]로 읽어요.'),
      pick('머리를 짧게 잘랐어요.', '짧게', '✂️', ['짤께', '짧께'], '소리는 [짤께], 받침은 ㄼ이에요.'),
      pick('운동장이 아주 넓어요.', '넓어요', '⚽', ['널버요', '넒어요'], '소리는 [널버요], 받침은 ㄼ이에요.'),
      pick('나는 아빠를 닮았어요.', '닮았어요', '👨', ['달맜어요', '닯았어요'], '소리는 [달마써요], 받침은 ㄻ이에요.'),
      pick('바스락바스락 낙엽을 밟았어요.', '밟았어요', '🍂', ['발밨어요', '밞았어요'], '소리는 [발바써요], 받침은 ㄼ이에요.'),
      pick('강아지가 내 손을 핥아요.', '핥아요', '🐶', ['할타요', '핧아요'], '소리는 [할타요], 받침은 ㄾ이에요.'),
      pick('물이 보글보글 끓어요.', '끓어요', '♨️', ['끌어요', '끄러요'], '소리는 [끄러요], 받침은 ㅀ이에요. ‘끌어요’는 의자를 끌 때 써요.'),
      pick('산에서 길을 잃었어요.', '잃었어요', '⛰️', ['일었어요', '이렀어요'], '소리는 [이러써요], 받침은 ㅀ이에요.'),
    ],
  },
  {
    num: 8, group: '어려움', name: '어른도 헷갈리는 말', sample: '안 돼요', steps: ['choose', 'write', 'read'], puzzle: large,
    items: [
      pick('복도에서 뛰면 안 돼요.', '돼요', '🙅', ['되요', '대요'], '‘되어요’를 줄이면 ‘돼요’가 돼요.'),
      pick('아직 밥을 먹지 않았어요.', '않았어요', '🍚', ['안았어요', '않앗어요'], '‘먹지’처럼 ‘-지’ 뒤에는 ‘않’을 써요.'),
      pick('퀴즈의 답을 맞혔어요.', '맞혔어요', '💡', ['맞췄어요', '마쳤어요'], '답은 맞히고, 퍼즐은 맞춰요.'),
      pick('푹 쉬어서 감기가 나았어요.', '나았어요', '🤧', ['낳았어요', '낫았어요'], '병은 낫고, 아기는 낳아요.'),
      pick('며칠 동안 비가 왔어요.', '며칠', '🌧️', ['몇일', '몇칠'], '‘몇 일’로는 쓰지 않아요. 언제나 ‘며칠’이에요.'),
      pick('선생님이 한글을 가르쳐요.', '가르쳐요', '👩‍🏫', ['가르켜요', '가리켜요'], '공부는 가르치고, 손가락으로는 가리켜요.'),
      pick('이따가 숙제할 거예요.', '거예요', '✏️', ['거에요', '꺼예요'], '‘거이에요’를 줄이면 ‘거예요’가 돼요.'),
      pick('오랜만에 친구를 만났어요.', '오랜만에', '🤗', ['오랫만에', '오렌만에'], '‘오래간만에’를 줄인 말이라 ㄴ 받침을 써요.'),
      pick('오늘은 왠지 기분이 좋아요.', '왠지', '😊', ['웬지', '왼지'], '‘왜인지’를 줄인 말이라 ‘왠’을 써요.'),
      pick('배고파서 금세 다 먹었어요.', '금세', '🍽️', ['금새', '금쎄'], '‘금시에’를 줄인 말이라 ‘세’를 써요.'),
    ],
  },
];

// 영어 낱말: 영어, 그림, 뜻, (헷갈리는 철자)
const e = (word, pic, ko, wrong) => ({ id: word, word, pic, ko, wrong });
const es = (sentence, word, pic, ko) => ({ id: sentence, sentence, word, pic, ko });
const ep = (sentence, word, pic, ko, wrong, tip) => ({ id: sentence, sentence, word, pic, ko, wrong, tip });

const ENGLISH = [
  {
    num: 1, group: '쉬움', name: '세 글자 낱말', sample: 'cat', steps: ['meet', 'trace'], puzzle: small,
    items: [
      e('cat', '🐱', '고양이'), e('dog', '🐶', '개'), e('pig', '🐷', '돼지'), e('sun', '☀️', '해'), e('bus', '🚌', '버스'),
      e('cow', '🐮', '소'), e('bee', '🐝', '벌'), e('egg', '🥚', '달걀'), e('fox', '🦊', '여우'), e('hat', '🎩', '모자'),
    ],
  },
  {
    num: 2, group: '쉬움', name: '네 글자 낱말', sample: 'fish', steps: ['meet', 'trace'], puzzle: { cols: 3, rows: 2, every: true },
    items: [
      e('fish', '🐟', '물고기'), e('duck', '🦆', '오리'), e('milk', '🥛', '우유'), e('star', '⭐', '별'), e('book', '📖', '책'),
      e('frog', '🐸', '개구리'), e('tree', '🌳', '나무'), e('moon', '🌙', '달'), e('cake', '🍰', '케이크'), e('bear', '🐻', '곰'),
    ],
  },
  {
    num: 3, group: '보통', name: '글자 맞추기', sample: 'apple', steps: ['meet', 'build', 'write'], puzzle: { cols: 3, rows: 3, every: false },
    items: [
      e('apple', '🍎', '사과'), e('tiger', '🐯', '호랑이'), e('lemon', '🍋', '레몬'), e('house', '🏠', '집'), e('train', '🚂', '기차'),
      e('robot', '🤖', '로봇'), e('pizza', '🍕', '피자'), e('snake', '🐍', '뱀'), e('zebra', '🦓', '얼룩말'), e('panda', '🐼', '판다'),
    ],
  },
  {
    num: 4, group: '보통', name: '헷갈리는 철자', sample: 'rabbit', steps: ['meet', 'choose', 'write'], puzzle: large,
    items: [
      e('rabbit', '🐰', '토끼', ['rabit', 'rabbet']), e('banana', '🍌', '바나나', ['bananna', 'banena']),
      e('monkey', '🐵', '원숭이', ['monky', 'mankey']), e('tomato', '🍅', '토마토', ['tomatoe', 'tometo']),
      e('cheese', '🧀', '치즈', ['cheez', 'chease']), e('pencil', '✏️', '연필', ['pensil', 'pencel']),
      e('turtle', '🐢', '거북이', ['turtel', 'tertle']), e('rocket', '🚀', '로켓', ['roket', 'rockit']),
      e('carrot', '🥕', '당근', ['carot', 'carret']), e('guitar', '🎸', '기타', ['gitar', 'guiter']),
    ],
  },
  {
    num: 5, group: '어려움', name: '짧은 문장', sample: 'I like it', steps: ['order', 'write', 'read'], puzzle: large,
    items: [
      es('I like apples.', 'apples', '🍎', '나는 사과를 좋아해요.'), es('The dog is big.', 'dog', '🐶', '그 개는 커요.'),
      es('I drink milk.', 'milk', '🥛', '나는 우유를 마셔요.'), es('She is my mom.', 'mom', '👩', '이분은 우리 엄마예요.'),
      es('We go to school.', 'school', '🏫', '우리는 학교에 가요.'), es('I can ride a bike.', 'bike', '🚲', '나는 자전거를 탈 수 있어요.'),
      es('The cat is on the box.', 'box', '📦', '고양이가 상자 위에 있어요.'), es('I have a red balloon.', 'balloon', '🎈', '나는 빨간 풍선이 있어요.'),
      es('It is raining today.', 'raining', '🌧️', '오늘은 비가 와요.'), es("Let's play soccer.", 'soccer', '⚽', '축구 하자.'),
    ],
  },
  {
    num: 6, group: '어려움', name: '소리가 같은 말', sample: 'see sea', steps: ['choose', 'write', 'read'], puzzle: large,
    items: [
      ep('I have two hands.', 'two', '🙌', '나는 손이 두 개예요.', ['too', 'to'], '숫자 2는 two예요. too는 ‘~도’라는 뜻이고, 소리가 같아요.'),
      ep('The sun is hot.', 'sun', '☀️', '해는 뜨거워요.', ['son', 'san'], '해는 sun, 아들은 son이에요. 소리가 같아요.'),
      ep('I can see a bird.', 'see', '🐦', '새가 보여요.', ['sea', 'si'], '보다는 see, 바다는 sea예요. 소리가 같아요.'),
      ep('I ate an apple.', 'ate', '🍎', '나는 사과를 먹었어요.', ['eight', 'aet'], '먹었다는 ate, 숫자 8은 eight예요. 소리가 같아요.'),
      ep('Nice to meet you.', 'meet', '🤝', '만나서 반가워요.', ['meat', 'mit'], '만나다는 meet, 고기는 meat예요. 소리가 같아요.'),
      ep('I know the answer.', 'know', '💡', '나는 답을 알아요.', ['no', 'now'], '알다는 know예요. 앞의 k는 소리가 나지 않아서 no와 똑같이 들려요.'),
      ep('I write my name.', 'write', '📝', '나는 내 이름을 써요.', ['right', 'wright'], '쓰다는 write, 오른쪽은 right예요. 앞의 w는 소리가 나지 않아요.'),
      ep('I can hear a song.', 'hear', '🎵', '노래가 들려요.', ['here', 'heer'], '듣다는 hear예요. 안에 ear(귀)가 들어 있어요. 여기는 here예요.'),
      ep('Good night, Mom.', 'night', '🌙', '엄마, 안녕히 주무세요.', ['knight', 'nite'], '밤은 night, 기사는 knight예요. gh는 소리가 나지 않아요.'),
      ep('This flower is pretty.', 'flower', '🌷', '이 꽃은 예뻐요.', ['flour', 'flover'], '꽃은 flower, 밀가루는 flour예요. 소리가 같아요.'),
    ],
  },
];

// id 는 기록에 쓰는 번호다. 한글은 1부터, 영어는 101부터
const withLang = (levels, lang, start) => levels.map((level) => ({
  ...level, lang, id: start + level.num, items: level.items.map((item) => ({ ...item, lang })),
}));
export const LEVELS = [...withLang(KOREAN, 'ko', 0), ...withLang(ENGLISH, 'en', 100)];
