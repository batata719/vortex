import type { AriaMood } from '../art/ariaSvg.ts';
import type { BiomeId } from '../art/biomes.ts';

export type ArchiveId =
  | 'log_sanctuary'
  | 'log_abyssal'
  | 'log_capsules'
  | 'log_arconte'
  | 'log_solar'
  | 'log_resonance'
  | 'log_hangar'
  | 'log_corrupted';

export interface ArchiveLogDef {
  id: ArchiveId;
  code: string;
  title: string;
  unlockHint: string;
  body: string;
}

export const ARCHIVE_LOGS: ArchiveLogDef[] = [
  {
    id: 'log_sanctuary',
    code: 'ARQ-01',
    title: 'O Último Santuário',
    unlockHint: 'Disponível desde o início.',
    body: 'Quando o Vórtice engoliu a Malha de Aethel, apenas esta estação orbital restou na borda segura. Como Piloto de Ressonância, você projeta naves remotamente para conter o colapso. Se um chassi cair, a caixa-preta traz os Fragmentos de Núcleo intactos de volta.',
  },
  {
    id: 'log_abyssal',
    code: 'ARQ-02',
    title: 'Camada 1 — Setor Abissal',
    unlockHint: 'Inicie um mergulho no Setor Abissal.',
    body: 'O perímetro mais externo da anomalia ainda preserva ruínas frias dos antigos faróis. Aqui rondam os primeiros Ecos Corrompidos: drones de manutenção que perderam sua diretriz. A turbulência é leve, mas suficiente para exigir o controle autônomo de armas da A.R.I.A.',
  },
  {
    id: 'log_capsules',
    code: 'ARQ-03',
    title: 'Expedições Perdidas',
    unlockHint: 'Quebre uma Cápsula Perdida ou ative um Farol.',
    body: 'Antes do Santuário, esquadrões inteiros tentaram religar os Faróis de Sincronização. Suas cápsulas de suprimentos ainda vagam pela anomalia com módulos intactos de emergência. Sincronize um Farol por 5 segundos para restaurar o sinal e receber carga extra.',
  },
  {
    id: 'log_arconte',
    code: 'ARQ-04',
    title: 'ARCONTE-01, O Vigia',
    unlockHint: 'Derrote o primeiro Chefe.',
    body: 'Construído para proteger os portões da Malha contra intrusos, ARCONTE-01 teve seu núcleo partido pela anomalia. Preso em uma diretriz fantasma, ele dispara anéis de contenção contra qualquer sinal ordenado. Liberar seu núcleo restaura dados vitais da estação.',
  },
  {
    id: 'log_solar',
    code: 'ARQ-05',
    title: 'Camada 2 — Forja Solar',
    unlockHint: 'Sobreviva até 02:00 (Forja Solar).',
    body: 'Abaixo da borda fria jazem as antigas usinas que alimentavam toda a Malha de Aethel. Os reatores ainda queimam sem supervisão, gerando rupturas térmicas constantes. Somente chassis calibrados e saltos de fase precisos atravessam esta camada.',
  },
  {
    id: 'log_resonance',
    code: 'ARQ-06',
    title: 'Ressonância Crítica',
    unlockHint: 'Realize uma Evolução de Arma.',
    body: 'Em campo, a A.R.I.A. imprime módulos usando Estilhaços de Dados coletados dos Ecos. Quando dois módulos compatíveis operam no limite, ocorre uma Ressonância Crítica. A fusão cria protótipos instáveis capazes de rasgar enxames inteiros.',
  },
  {
    id: 'log_hangar',
    code: 'ARQ-07',
    title: 'Chassis de Elite',
    unlockHint: 'Desbloqueie a nave Specter ou Titan.',
    body: 'O Vanguard serviu às primeiras gerações de pilotos da Malha de Aethel. Com Fragmentos suficientes, o Santuário reconstrói dois projetos perdidos: o Specter, ágil e letal em fase, e o Titan, forjado para suportar calor extremo e campos de escudo.',
  },
  {
    id: 'log_corrupted',
    code: 'ARQ-08',
    title: 'Horizonte Corrompido',
    unlockHint: 'Alcance 04:00 ou derrote o Núcleo do Vórtice.',
    body: 'No fundo da anomalia, a própria geometria do espaço se repete em loop. Ecos mais antigos evoluem em variantes Elite e os limitadores do reator precisam ser desligados. Você não fecha o Vórtice aqui — mas impede que ele alcance o Santuário.',
  },
];

export interface AriaLine {
  text: string;
  mood: AriaMood;
}

export const ARIA_LINES = {
  syncOpening: {
    text: 'Sinal estabilizado, Piloto. Vamos calibrar o chassi antes do mergulho.',
    mood: 'calm' as AriaMood,
  },
  calibStep1: {
    text: 'A turbulência é forte. Foque só em pilotar — eu assumo as armas.',
    mood: 'calm' as AriaMood,
  },
  calibStep2: {
    text: 'Colete os Estilhaços de Dados. Posso imprimir um módulo novo com isso.',
    mood: 'calm' as AriaMood,
  },
  calibStep3: {
    text: 'Ruptura detectada! Use o Salto de Fase para atravessar o impacto.',
    mood: 'danger' as AriaMood,
  },
  calibDone: {
    text: 'Calibração completa. Bem-vindo ao Setor Abissal. Aguente firme.',
    mood: 'calm' as AriaMood,
  },
  resonanceCreated: {
    text: 'Ressonância Crítica estável! Novo protótipo online, Piloto.',
    mood: 'alert' as AriaMood,
  },
  overclockApplied: {
    text: 'Limitadores de segurança desativados. Reator em sobrecarga controlada!',
    mood: 'alert' as AriaMood,
  },
  beaconReady: {
    text: 'Farol sincronizado! Pacote de suprimentos liberado na área.',
    mood: 'calm' as AriaMood,
  },
  blackBoxRecovered: 'Chassi perdido, mas resgatei seus Fragmentos de Núcleo para o Santuário.',
};

export const BIOME_ARIA_LINES: Record<BiomeId, { layerLabel: string; line: AriaLine }> = {
  abyssal: {
    layerLabel: 'CAMADA 01',
    line: { text: 'Camada 1 — Setor Abissal. A borda da antiga Malha.', mood: 'calm' },
  },
  solar: {
    layerLabel: 'CAMADA 02',
    line: { text: 'Camada 2 — Forja Solar. Os reatores antigos ainda estão queimando.', mood: 'alert' },
  },
  corrupted: {
    layerLabel: 'CAMADA 03',
    line: { text: 'Camada 3 — Vazio Corrompido. A realidade aqui está se desfazendo.', mood: 'danger' },
  },
};

export function getBossAriaLines(bossTier: number): { spawn: AriaLine; defeat: AriaLine } {
  if (bossTier === 1) {
    return {
      spawn: { text: 'ARCONTE-01 bloqueando o sinal! Cuidado com os anéis vermelhos.', mood: 'danger' },
      defeat: { text: 'ARCONTE-01 silenciado. Dados antigos salvos na caixa-preta.', mood: 'calm' },
    };
  }
  if (bossTier === 2) {
    return {
      spawn: { text: 'HELIO-CORE despertou! A temperatura do setor está disparando.', mood: 'danger' },
      defeat: { text: 'HELIO-CORE desligado. Caminho para o núcleo aberto!', mood: 'calm' },
    };
  }
  if (bossTier === 3) {
    return {
      spawn: { text: 'Atenção máxima! É o Núcleo do Vórtice — o centro da anomalia.', mood: 'danger' },
      defeat: { text: 'Núcleo contido! Podemos voltar ou forçar o Modo Infinito.', mood: 'alert' },
    };
  }
  return {
    spawn: { text: 'Eco Primordial detectado na fenda! Reator pronto para sobrecarga.', mood: 'danger' },
    defeat: { text: 'Eco dissipado. Dados de anomalia multiplicados!', mood: 'calm' },
  };
}
