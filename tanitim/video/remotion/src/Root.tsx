// Tanıtım videosu: public/ayar.json (sahneler + başlangıçlar), public/kelimeler.json, public/ses.wav, public/ekran/*.png
import {CalculateMetadataFunction, Composition, staticFile} from 'remotion';
import {Kapak, Tanitim, TanitimProps} from './Tanitim';

const yukle: CalculateMetadataFunction<TanitimProps> = async ({props}) => {
  const [ayar, kel] = await Promise.all([
    fetch(staticFile('ayar.json')).then((r) => r.json()),
    fetch(staticFile('kelimeler.json')).then((r) => r.json()),
  ]);
  return {props: {...props, ayar, kel}, durationInFrames: Math.round(ayar.sure * 30)};
};

export const RemotionRoot = () => (
  <>
    <Composition id="Tanitim" component={Tanitim} fps={30} width={1080} height={1920} durationInFrames={300} defaultProps={{}} calculateMetadata={yukle} />
    <Composition
      id="Kapak"
      component={Kapak}
      fps={30}
      width={1080}
      height={1920}
      durationInFrames={1}
      defaultProps={{}}
      calculateMetadata={(async (a: never) => ({...(await yukle(a)), durationInFrames: 1})) as never}
    />
  </>
);
