// 500 common Russian words, roughly from most to least frequent. Our own compilation and translations;
// the order is an estimate, not a measured ranking. One line = one lesson of 10. Format: russian=english
const COMMON = `
и=and;в=in, into;не=not;на=on, onto;я=I;быть=to be;он=he;с=with;что=what, that (conjunction);а=and, but (contrast)
это=this is, it is;как=how, like;она=she;по=along, according to;но=but;они=they;к=to, towards;у=at (someone's), by;ты=you (informal);из=out of, from (inside)
мы=we;за=behind, for (in favour of);вы=you (formal or plural);так=so, like this;же=(emphasis) but, the same;от=from (a person or point);сказать=to say (once);этот=this (one);который=which, who;мочь=to be able to, can
человек=person;о=about;один=one;ещё=still, more;бы=would (conditional particle);такой=such;только=only;себя=oneself;своё=one's own (neuter);какой=which, what kind of
когда=when;уже=already;для=for (the benefit of);вот=here is;кто=who;да=yes;говорить=to speak, to talk;год=year;знать=to know;мой=my
до=until, before;или=or;если=if;время=time;рука=hand, arm;нет=no, there is no;самый=the most;ни=neither, not a;стать=to become;большой=big
даже=even;другой=other, different;наш=our;свой=one's own;ну=well (filler);под=under;где=where;дело=matter, business;есть=there is, to eat;сам=myself, himself (emphatic)
раз=time (occasion), once;чтобы=in order to;два=two;там=there;чем=than;глаз=eye;жизнь=life;первый=first;день=day;тут=here (colloquial)
ничто=nothing;потом=then, afterwards;очень=very;со=with (before consonant clusters);хотеть=to want;ли=whether;при=in the presence of, during;голова=head;надо=it is necessary;без=without
видеть=to see;идти=to go (on foot);теперь=now (by this point);тоже=also, too;стоять=to stand;друг=friend;дом=house, home;сейчас=right now;можно=it is possible, may I;после=after
слово=word;здесь=here;думать=to think;место=place;спросить=to ask (once);через=through, in (time from now);лицо=face;тогда=then, at that time;ведь=after all;хороший=good
каждый=each, every;новый=new;жить=to live;должный=due, proper;смотреть=to watch, to look;почему=why;потому=that is why;сторона=side;просто=simply, just;нога=leg, foot
сидеть=to sit;понять=to understand (once);иметь=to have, to possess;конечный=final;делать=to do, to make;вдруг=suddenly;над=above, over;взять=to take (once);никто=nobody;сделать=to get done
дверь=door;перед=in front of;нужный=needed, necessary;понимать=to understand;казаться=to seem;работа=work, job;три=three;ваш=your (formal);уж=really, already (emphatic);земля=earth, land
конец=end;несколько=several;час=hour;голос=voice;город=city, town;последний=last;пока=while, bye;хорошо=well, good (adverb);давать=to give;вода=water
более=more (formal);хотя=although;всегда=always;второй=second;куда=where to;пойти=to set off;стол=table;ребёнок=child;увидеть=to catch sight of;сила=strength, force
отец=father;женщина=woman;машина=car, machine;случай=case, occasion;ночь=night;сразу=at once, immediately;мир=world, peace;совсем=completely;остаться=to remain;об=about (before vowels)
вид=view, type;выйти=to go out;дать=to give (once);работать=to work;любить=to love;старый=old;почти=almost;ряд=row, series;оказаться=to turn out to be;начало=beginning
твой=your (informal);вопрос=question;много=a lot, many;война=war;снова=again;ответить=to answer (once);между=between;подумать=to think for a moment;опять=once again;белый=white
деньги=money;значить=to mean;про=about (colloquial);лишь=merely;минута=minute;жена=wife;посмотреть=to take a look;правда=truth;главный=main, chief;страна=country
свет=light;ждать=to wait;мать=mother;будто=as if;никогда=never;товарищ=comrade;дорога=road, way;однако=however;лежать=to lie (be lying down);именно=precisely, namely
окно=window;никакой=no, none whatsoever;найти=to find (once);писать=to write;комната=room;Москва=Moscow;часть=part;вообще=in general;книга=book;маленький=small, little
улица=street;решить=to decide (once);далёкий=distant;душа=soul;чуть=slightly;вернуться=to return, to come back;утро=morning;некоторый=some, certain;считать=to count, to consider;сколько=how much, how many
помнить=to remember;вечер=evening;пол=floor;таки=after all (colloquial particle);получить=to receive (once);народ=people, nation;плечо=shoulder;хоть=at least;сегодня=today;бог=god
вместе=together;взгляд=glance, point of view;ходить=to go (regularly);зачем=what for;чёрный=black;понятный=understandable;смеяться=to laugh;мальчик=boy;молодой=young;несмотря=despite
письмо=letter (mail);семья=family;школа=school;власть=power, authority;ребята=guys, kids;сын=son;дочь=daughter;брат=brother;сестра=sister;муж=husband
девушка=young woman;девочка=little girl;мужчина=man;дети=children;люди=people;мама=mum;папа=dad;бабушка=grandmother;дедушка=grandfather;имя=first name
начать=to begin (once);начинать=to begin;кончить=to finish (once);открыть=to open (once);закрыть=to close (once);читать=to read;слушать=to listen;слышать=to hear;петь=to sing;играть=to play
пить=to drink;спать=to sleep;бежать=to run;лететь=to fly;ехать=to go (by vehicle);гулять=to stroll, to go for a walk;купить=to buy (once);продать=to sell (once);платить=to pay;стоить=to cost
нести=to carry;держать=to hold;бросить=to throw, to quit;поднять=to lift;положить=to put (lay down);поставить=to put (stand up);сесть=to sit down;встать=to stand up;лечь=to lie down;упасть=to fall
искать=to look for;терять=to lose;помогать=to help;просить=to ask for;отвечать=to answer;спрашивать=to ask a question;рассказать=to tell (a story);объяснить=to explain;показать=to show;учить=to teach, to learn
учиться=to study;забыть=to forget;вспомнить=to recall;верить=to believe;надеяться=to hope;бояться=to be afraid;чувствовать=to feel;нравиться=to be pleasing, to like;радоваться=to be glad;плакать=to cry
улыбаться=to smile;кричать=to shout;молчать=to be silent;звать=to call (by name);звонить=to phone;встретить=to meet (once);гость=guest;приехать=to arrive (by vehicle);прийти=to arrive (on foot);уйти=to leave (on foot)
уехать=to leave (by vehicle);войти=to enter;подойти=to approach;пройти=to pass by;принести=to bring;получаться=to work out;случиться=to happen;происходить=to take place;продолжать=to continue;кончаться=to come to an end
четыре=four;пять=five;шесть=six;семь=seven;восемь=eight;девять=nine;десять=ten;сто=hundred;тысяча=thousand;миллион=million
третий=third;половина=half;пара=pair, couple;число=number, date;неделя=week;месяц=month, moon;век=century;секунда=second (unit of time);весна=spring (season);лето=summer
осень=autumn;зима=winter;понедельник=Monday;вторник=Tuesday;среда=Wednesday;четверг=Thursday;пятница=Friday;суббота=Saturday;воскресенье=Sunday;праздник=holiday, celebration
вчера=yesterday;завтра=tomorrow;рано=early;поздно=late;долго=for a long time;часто=often;редко=rarely;иногда=sometimes;скоро=soon;давно=long ago
быстро=quickly;медленно=slowly;громко=loudly;тихо=quietly;далеко=far away;близко=nearby;рядом=next to, close by;вверх=upwards;вниз=downwards;назад=backwards, ago
вперёд=forwards;направо=to the right;налево=to the left;прямо=straight ahead;домой=homewards;дома=at home;везде=everywhere;нигде=nowhere;туда=to there;сюда=to here
плохой=bad;красивый=beautiful;высокий=tall, high;низкий=low;длинный=long;короткий=short;широкий=wide;узкий=narrow;тяжёлый=heavy, difficult;лёгкий=light, easy
горячий=hot (to the touch);холодный=cold;тёплый=warm;сухой=dry;мокрый=wet;чистый=clean;грязный=dirty;полный=full;пустой=empty;сильный=strong
слабый=weak;добрый=kind;злой=angry, evil;весёлый=cheerful;грустный=sad;счастливый=happy;умный=clever;глупый=stupid;богатый=rich;бедный=poor
дорогой=expensive, dear;дешёвый=cheap;важный=important;интересный=interesting;скучный=boring;трудный=difficult, hard;простой=simple;разный=various, different;одинаковый=identical;настоящий=real, genuine
красный=red;синий=dark blue;голубой=light blue;зелёный=green;жёлтый=yellow;серый=grey;коричневый=brown;розовый=pink;оранжевый=orange (colour);цвет=colour
тело=body;волос=a hair;ухо=ear;нос=nose;рот=mouth;зуб=tooth;язык=tongue, language;шея=neck;спина=back (of the body);грудь=chest
палец=finger, toe;колено=knee;сердце=heart;кровь=blood;кожа=skin, leather;здоровье=health;болезнь=illness;боль=pain;врач=doctor;больница=hospital
еда=food;хлеб=bread;молоко=milk;мясо=meat;рыба=fish;суп=soup;соль=salt;сахар=sugar;чай=tea;кофе=coffee
яйцо=egg;масло=butter, oil;сыр=cheese;овощ=vegetable;фрукт=fruit;яблоко=apple;картошка=potatoes;завтрак=breakfast;обед=lunch;ужин=dinner, supper
природа=nature;небо=sky;солнце=sun;луна=the Moon;звезда=star;воздух=air;огонь=fire;ветер=wind;дождь=rain;снег=snow
`.trim().split('\n').map(line => line.split(';').map(entry => entry.split('=')));
