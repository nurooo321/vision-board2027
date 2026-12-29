// Real photographs (sources in CREDITS.md). File name = slot, "jan.a" -> jan-a.webp
import type { Lang } from './content';
const files = import.meta.glob('./photos/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const cuts = import.meta.glob('./photos/cut/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
export const photo = (slot: string) => files[`./photos/${slot.replace('.', '-')}.webp`];
export const CUT: Record<string, string> = Object.fromEntries(Object.entries(cuts).map(([k, v]) => [k.slice(k.lastIndexOf('/') + 1, -5), v]));
const c = (tr: string, en: string): Record<Lang, string> => ({ tr, en });
export const CAPS: Record<string, Record<Lang, string>> = {
  'in.a': c('ben, 2027', 'me, 2027'), 'in.b': c('günün ilk kahvesi', 'first coffee of the day'), 'in.c': c('sakin yerler', 'quiet places'),
  'bd.car': c('planlı günler', 'well-planned days'), 'bd.car2': c('temiz bir sayfa', 'a clean page'), 'bd.tr': c('sahil yolu', 'the coast road'), 'bd.tr2': c('deniz molası', 'a sea break'), 'bd.well': c('nefes al', 'breathe'), 'bd.well2': c('uzun kahvaltılar', 'long breakfasts'), 'bd.cr': c('başka bir bakış', 'another way to look'), 'bd.cr2': c('bir şarkı öğren', 'learn one song'), 'bd.mid': c('nefes kesen yerler', 'places that slow me down'), 'bd.love': c('iyi insanlar', 'good people'), 'bd.love2': c('paylaşılan sofralar', 'shared tables'),
  'jan.a': c('yavaş sabahlar', 'slow mornings'), 'jan.b': c('odaklandığım masa', 'where I focus'), 'jan.c': c('ilk adım', 'the first step'), 'feb.a': c('kendime çiçekler', 'flowers for me'), 'feb.b': c('renkli bir sofra', 'a colourful table'), 'feb.c': c('biraz sessizlik', 'a little silence'),
  'mar.a': c('kelime kelime', 'word by word'), 'mar.b': c('kütüphane günleri', 'library days'), 'mar.c': c('her gün biraz büyü', 'grow a little daily'), 'apr.a': c('kendi gözümden', 'through my own eyes'), 'apr.b': c('birlikte bakmak', 'looking at it together'), 'apr.c': c('çiçek açma zamanı', 'time to bloom'),
  'may.a': c('güneşli bir tarla', 'a field in the sun'), 'may.b': c('küçük bir ödül', 'a small reward'), 'may.c': c('kır çiçekleri', 'wildflowers'), 'jun.a': c('ferah bir başlangıç', 'a bright beginning'), 'jun.b': c('hazırlık masası', 'getting ready'), 'jun.c': c('üst üste, azar azar', 'little by little'),
  'jul.a': c('ilk yudum, ilk fikir', 'first sip, first idea'), 'jul.b': c('kâğıttaki ürün', 'the idea on paper'), 'jul.c': c('mola zamanı', 'time for a break'), 'aug.a': c('ağustos mavisi', 'August blue'), 'aug.b': c('anlatacak çok şey var', 'so much to share'), 'aug.c': c('dalgaların sesi', 'the sound of waves'),
  'sep.a': c('yol çağırıyor', 'the road is calling'), 'sep.b': c('rüzgârı arkama aldım', 'wind behind me'), 'sep.c': c('ben ve dağlar', 'me and the mountains'), 'oct.a': c('hayalimdeki ev', 'my dream home'), 'oct.b': c('en sevdiğim köşe', 'my favourite corner'), 'oct.c': c('sıcak mutfaklar', 'warm kitchens'),
  'nov.a': c('kalabalık sofralar', 'a full table'), 'nov.b': c('sonbahar yolu', 'the autumn path'), 'nov.c': c('evde pişen şeyler', 'baked at home'), 'dec.a': c('yılın son ışığı', 'last light of the year'), 'dec.b': c('evde müzik', 'music at home'), 'dec.c': c('gidecek kartlar', 'cards to send'),
  'dr.a': c('ışık dolu bir ev', 'a home full of light'), 'dr.b': c('sonsuz mavi', 'endless blue'), 'dr.c': c('sessiz sabahlar', 'silent mornings'), 'dr.d': c('yeni bir dost', 'a new friend'),
};
