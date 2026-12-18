import type { WrappedSlide } from '@/utils/wrapped'

/**
 * The Wrapped stories, written by hand per person: year → user id → story.
 * `preview` lets that person open it outside the season, to try it out.
 *
 * To change a story, edit the text here. Nothing is computed from the data.
 */
export const WRAPPED_STORIES: Record<
  number,
  Record<string, { preview: boolean; slides: WrappedSlide[] }>
> = {
  '2026': {
    '22cb4e60-89d8-4873-a52a-0e227826c4e1': {
      preview: true,
      slides: [
        {
          key: 'streak',
          emoji: '🔥',
          kicker: 'Jouw 2026',
          headline: '25 weken op rij',
          sub: 'Sinds 5 juli heb je geen enkele week overgeslagen.',
          rows: [
            {
              label: 'Workouts',
              value: '72',
            },
            {
              label: 'Sets',
              value: '554',
            },
            {
              label: 'Getild',
              detail: 'ongeveer 39 olifanten',
              value: '192.533 kg',
            },
          ],
        },
        {
          key: 'goal',
          emoji: '🎯',
          kicker: 'Het doel',
          headline: '4× per week',
          sub: 'Gehaald in 8 van de 25 weken. Gemiddeld kwam je op 2,9 per week.',
          rows: [
            {
              label: 'Beste weken',
              detail: '20 juli en 21 september',
              value: '5 workouts',
            },
            {
              label: 'Sinds het een habit is',
              detail: 'vanaf 1 november',
              value: '1 van de 6 weken',
            },
          ],
        },
        {
          key: 'sunday',
          emoji: '📅',
          kicker: 'Jouw gymdag',
          headline: 'Zondag',
          sub: '15 workouts op zondag. Donderdag en zaterdag kwamen er het slechtst vanaf, met elk 5.',
          rows: [
            {
              label: 'Vroegste start',
              detail: '21 september',
              value: '10:34',
            },
            {
              label: 'Laatste start',
              detail: '21 juli',
              value: '22:05',
            },
          ],
        },
        {
          key: 'comeback',
          emoji: '💪',
          kicker: 'De comeback',
          headline: 'Van 10 naar 26 kg',
          sub: 'In juli begon je met incline push-ups en dumbbells van 10 kg, en logde je 12 pijnscores op push-oefeningen. De laatste was op 13 oktober.',
          rows: [
            {
              label: 'Dumbbell Bench Press',
              detail: '10 kg × 9 → 22 kg × 10',
              value: '+126%',
            },
            {
              label: 'Machine Chest Press',
              detail: '30 kg × 8 → 55 kg × 13',
              value: '+107%',
            },
            {
              label: 'Hoogste pijnscore',
              detail: '21 augustus en 13 september',
              value: '3',
            },
          ],
        },
        {
          key: 'growth',
          emoji: '📈',
          kicker: 'Zoveel sterker',
          headline: '+40 kg',
          sub: 'Zoveel ging er bij op de leg press, in twaalf weken.',
          rows: [
            {
              label: 'Leg Press',
              detail: '80 kg × 10 → 120 kg × 15',
              value: '+69%',
            },
            {
              label: 'Chest-Supported Row',
              detail: '65 kg × 15 → 100 kg × 11',
              value: '+40%',
            },
            {
              label: 'Barbell Bent-over Row',
              detail: '60 kg × 11 → 85 kg × 9',
              value: '+35%',
            },
            {
              label: 'Hammer Curl',
              detail: '14 kg in juli, 16 kg in december',
              value: '+2 kg',
            },
          ],
        },
        {
          key: 'hack-squat',
          emoji: '🎢',
          kicker: 'Hack squat',
          headline: '50 → 30 → 50',
          sub: 'Op 7 augustus begon je met 50 kg. Een week later lag er 30 kg op.',
          rows: [
            {
              label: '7 augustus',
              value: '50 kg × 5',
            },
            {
              label: '16 augustus',
              value: '30 kg × 9',
            },
            {
              label: '13 december',
              value: '50 kg × 9',
            },
          ],
        },
        {
          key: 'calves',
          emoji: '🦵',
          kicker: 'Zwaarste lift',
          headline: '150 kg',
          sub: 'Je zwaarste lift van het jaar is een kuitoefening. Op dag één lag er al 150 kg op de seated calf raise. Zwaarder werd het niet, wel meer reps.',
          rows: [
            {
              label: '5 juli',
              value: '150 kg × 12',
            },
            {
              label: '2 oktober',
              value: '150 kg × 16',
            },
            {
              label: '22 november',
              detail: 'de laatste keer',
              value: '120 kg × 10',
            },
          ],
        },
        {
          key: 'one-hit',
          emoji: '👻',
          kicker: 'Eén keer en nooit meer',
          headline: '9 oefeningen',
          sub: 'Eén keer geprobeerd. Daarna nooit meer iets van gehoord.',
          rows: [
            {
              label: 'Wall sit',
              detail: '11 juli',
              value: "45 'reps'",
            },
            {
              label: 'Walking lunge',
              detail: '11 september',
              value: '5 kg × 14',
            },
            {
              label: 'Dumbbell Skull Crushers',
              detail: '21 september',
              value: '8 kg × 7',
            },
            {
              label: 'Overhead Triceps Extension',
              detail: '21 augustus',
              value: '12,5 kg × 8',
            },
            {
              label: 'en nog 5 andere',
            },
            {
              label: 'Hex Bar Deadlift',
              detail: '3 sessies, toen verdwenen',
              value: '80 → 95 kg',
            },
          ],
        },
        {
          key: 'small-big',
          emoji: '⏱️',
          kicker: 'Klein en groot',
          headline: '1 set',
          sub: 'Je kleinste workout: 21 juli om 22:05, één set van 9 incline push-ups.',
          rows: [
            {
              label: 'Grootste workout',
              detail: '21 september, 78 minuten',
              value: '22 sets',
            },
            {
              label: 'Vergeten op te slaan',
              detail: 'pas de volgende dag of later gedaan',
              value: '14 keer',
            },
            {
              label: 'Record',
              detail: 'Pull A van 10 juli',
              value: '6 dagen open',
            },
          ],
        },
        {
          key: 'weight',
          emoji: '⚖️',
          kicker: 'De weegschaal',
          headline: '38 wegingen',
          sub: 'Van 94,8 kg in mei naar 91,2 kg op 11 september. Achttien dagen later stond er weer 94,9.',
          rows: [
            {
              label: 'Laagste',
              detail: '11 september',
              value: '91,2 kg',
            },
            {
              label: 'Laatste weging',
              detail: '10 november',
              value: '94,3 kg',
            },
          ],
        },
        {
          key: 'outro',
          emoji: '🎉',
          kicker: 'Dat was 2026',
          headline: 'Op naar 2027',
          sub: 'Zelfde tijd volgend jaar?',
          rows: [
            {
              label: 'Workouts',
              value: '72',
            },
            {
              label: 'Weken op rij',
              value: '25',
            },
            {
              label: 'Dumbbells',
              value: '10 → 26 kg',
            },
          ],
        },
      ],
    },
    '8c25e47b-9198-4f61-b54b-c94064a0a56b': {
      preview: true,
      slides: [
        {
          key: 'intro',
          emoji: '🎁',
          kicker: 'Jouw 2026',
          headline: 'Wrapped',
          sub: 'Je eerste workout in de app was op 10 augustus. Tijd om te kijken wat er sindsdien is gebeurd.',
        },
        {
          key: 'machine',
          emoji: '🤖',
          kicker: 'De machine',
          headline: '75 workouts',
          sub: 'In 13 van de 14 weken dat je trainde stond je er 5 dagen.',
          rows: [
            {
              label: 'Sets',
              value: '1.336',
            },
            {
              label: 'Getild',
              detail: 'ongeveer 127 olifanten',
              value: '635.669 kg',
            },
            {
              label: 'Vrijdagen met twee workouts',
              detail: 'rond de lunch en rond 16:00',
              value: '6',
            },
          ],
        },
        {
          key: 'clock',
          emoji: '⏰',
          kicker: 'Als de klok',
          headline: '17:4x',
          sub: '49 van je workouts begonnen tussen 17:00 en 17:50. Op vrijdag was het rond 11:45.',
          rows: [
            {
              label: 'Vaakst',
              detail: 'elk 4 keer',
              value: '17:41, 17:44, 17:47',
            },
            {
              label: 'Enige weekendworkout',
              detail: 'zaterdag 12 september',
              value: '08:44',
            },
          ],
        },
        {
          key: 'bench',
          emoji: '🏆',
          kicker: 'Bench press',
          headline: '130 kg',
          sub: 'Op 7 december. Dat is 1,7 keer je lichaamsgewicht, volgens je enige weging.',
          rows: [
            {
              label: '10 augustus',
              value: '100 kg × 6',
            },
            {
              label: '14 september',
              value: '125 kg × 1',
            },
            {
              label: '7 december',
              value: '130 kg × 1',
            },
            {
              label: 'Bench-sessies',
              detail: 'op 13 van de 14 maandagen',
              value: '25',
            },
          ],
        },
        {
          key: 'break',
          emoji: '🏝️',
          kicker: 'De pauze',
          headline: '25 dagen',
          sub: 'Tussen 18 september en 13 oktober trainde je niet, en je workout stond al die tijd open.',
          rows: [
            {
              label: 'Eerste dag terug',
              detail: 'twee reps meer dan ooit op 100 kg',
              value: '100 kg × 9',
            },
          ],
        },
        {
          key: 'growth',
          emoji: '📈',
          kicker: 'Zoveel sterker',
          headline: '+50 kg',
          sub: 'Zoveel ging er bij op de hip adduction. En dat was niet de enige.',
          rows: [
            {
              label: 'Hip Adduction',
              detail: '57,5 kg × 12 → 107,5 kg × 13',
              value: '+50 kg',
            },
            {
              label: 'Leg Extension',
              detail: '80 kg × 12 → 120 kg × 12',
              value: '+40 kg',
            },
            {
              label: 'Dips',
              detail: '95 kg × 9 → 130 kg × 10',
              value: '+35 kg',
            },
            {
              label: 'Pec Fly',
              detail: '72,5 kg × 9 → 100 kg × 9',
              value: '+27,5 kg',
            },
            {
              label: 'Pull-up',
              detail: '10 → 15 reps',
              value: '+5 reps',
            },
          ],
        },
        {
          key: 'plateau',
          emoji: '🧱',
          kicker: 'Niet alles groeit',
          headline: '10 kg',
          sub: 'Je skull crushers: 10 kg in augustus, 10 kg in december. Voor iemand die 130 kg bankdrukt.',
          rows: [
            {
              label: 'Incline Dumbbell Press',
              detail: 'sinds 31 augustus',
              value: '40 kg',
            },
          ],
        },
        {
          key: 'typo',
          emoji: '🤯',
          kicker: 'Record',
          headline: '124 reps',
          sub: 'Op 4 november deed je 124 reps hip adduction met 90 kg. Zegt de app.',
          rows: [
            {
              label: 'Waarschijnlijker',
              detail: 'met een 4 te veel',
              value: '12 reps',
            },
          ],
        },
        {
          key: 'one-hit',
          emoji: '👻',
          kicker: 'Eén keer en nooit meer',
          headline: 'Barbell Back Squat',
          sub: '110 kg × 6 op 19 augustus. Daarna nooit meer gelogd.',
          rows: [
            {
              label: 'De weegschaal',
              detail: '17 juli',
              value: '76,6 kg',
            },
            {
              label: 'Romanian deadlift machine',
              detail: '16 september',
              value: '82,5 kg × 9',
            },
            {
              label: 'Single arm tricep pushdown',
              detail: '30 oktober',
              value: '13,75 kg × 12',
            },
          ],
        },
        {
          key: 'arms',
          emoji: '💪',
          kicker: 'Meest gedaan',
          headline: 'Armen',
          sub: 'Je twee meest gedane oefeningen zijn allebei voor je armen.',
          rows: [
            {
              label: 'Triceps Pushdown',
              value: '26×',
            },
            {
              label: 'Incline Dumbbell Curl',
              value: '26×',
            },
            {
              label: 'Barbell Bench Press',
              value: '25×',
            },
            {
              label: 'Pec Fly',
              value: '25×',
            },
            {
              label: "'Legs + armen' zonder legs",
              value: '4×',
            },
          ],
        },
        {
          key: 'open',
          emoji: '🌙',
          kicker: 'Morgen is er weer een dag',
          headline: '25 keer',
          sub: 'Zo vaak sloot je een workout pas de volgende dag of later af, meestal vlak voor je aan de volgende begon.',
          rows: [
            {
              label: 'Record',
              detail: '18 september tot 13 oktober',
              value: '25 dagen',
            },
          ],
        },
        {
          key: 'outro',
          emoji: '🎉',
          kicker: 'Dat was 2026',
          headline: 'Op naar 2027',
          sub: 'Zelfde tijd volgend jaar?',
          rows: [
            {
              label: 'Workouts',
              value: '75',
            },
            {
              label: 'Bench press',
              value: '130 kg',
            },
            {
              label: 'Dagen per week',
              value: '5',
            },
          ],
        },
      ],
    },
  },
}
