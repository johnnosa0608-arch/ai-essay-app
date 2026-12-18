import type { AudienceLevel, EssayType } from '../types/critique';

export interface SampleEssay {
  id: string;
  title: string;
  essayType: EssayType;
  audienceLevel: AudienceLevel;
  promptNote: string;
  text: string;
}

export const SAMPLE_ESSAYS: SampleEssay[] = [
  {
    id: 'quiet-cities',
    title: 'The Case for Quieter Cities',
    essayType: 'Argumentative',
    audienceLevel: 'Undergraduate',
    promptNote: 'Urban policy persuasive essay (needs sharper counterargument and stronger thesis mechanics).',
    text: `Modern cities are often measured by their skyline, transit speed, and economic output, yet one of the most consequential dimensions of urban life goes largely unregulated: ambient noise. From constant highway hum and late-night delivery trucks to leaf blowers and construction sirens, chronic urban noise has become an invisible tax on public health. While many residents treat clamor as the inevitable price of vibrancy, cities should adopt strict acoustic zoning and electric-first municipal fleets because chronic noise measurably harms cardiovascular health and widens socioeconomic inequality.

Research consistently shows that noise is far more than an annoyance. The World Health Organization links prolonged exposure to environmental noise above 55 decibels with elevated cortisol, sleep fragmentation, and higher rates of hypertension. In dense neighborhoods bordering expressways or rail corridors, residents rarely experience genuine auditory rest, meaning their nervous systems remain in a low-grade state of vigilance even during sleep. When an entire city normalizes this baseline of stress, the cost shows up in clinic visits, lost productivity, and diminished cognitive stamina among school-aged children.

Crucially, this acoustic burden is not shared equally. Lower-income neighborhoods are disproportionately routed alongside freight corridors, industrial yards, and elevated highways, whereas wealthier districts enjoy tree-lined setbacks, soundproofing ordinances, and political leverage to reroute traffic. Treating noise solely as an individual problem—telling citizens to buy double-paned windows or sleep with earplugs—shifts a structural failure onto households that can least afford retrofits.

Some critics argue that stricter noise regulations risk dampening commercial vitality or slowing essential construction. However, quietness does not require emptiness. Cities like Paris and Oslo have demonstrated that electrifying buses, restricting nighttime heavy-truck deliveries, and replacing gas-powered maintenance equipment drastically reduce peak decibels without curbing street life. In fact, pedestrianized plazas and calmer streets tend to increase foot traffic for local shops because people actually want to linger outside and talk without shouting over engines.

Ultimately, urban policy shapes what a city values. By treating silence and acoustic comfort as shared civic infrastructure—on par with clean air and safe sidewalks—municipalities can foster healthier, fairer communities. A truly vibrant city should be measured not by how loud it roars, but by how comfortably its residents can think, rest, and gather.`,
  },
  {
    id: 'clockwork-garden',
    title: 'Repairing the Neighborhood Clock',
    essayType: 'College Admissions',
    audienceLevel: 'High School',
    promptNote: 'Personal statement draft (strong imagery, could deepen reflection on personal growth).',
    text: `Every Saturday morning for two years, I arrived at Mr. Alvarez's watch repair counter before the streetlamps finished clicking off. The shop smelled like brass polish and old paper, and the glass display case held dozens of stopped wristwatches waiting for patience rather than replacement. I originally took the weekend job because I needed gas money, not because I cared about mechanical gears.

At first, my hands shook whenever I lifted a hairspring with brass tweezers. In school, I was used to instant feedback: hit compile, check the red error line, fix the syntax, move on. Mechanical watches refused that impatience. If a tiny jewel bearing sat crooked by half a millimeter, the balance wheel simply refused to turn, offering no error message to point me toward my mistake. Twice during my first month I snapped a mainspring and expected Mr. Alvarez to send me home. Instead, he pulled up a stool, slid a jeweler's loupe across the felt mat, and told me to listen before I touched anything.

Over time, learning to repair watches changed how I approached everything else in my life. When I joined the robotics team in eleventh grade, our autonomous arm kept stalling mid-competition. While my teammates wanted to rewrite the entire control loop overnight, I asked everyone to pause and watch the physical drivetrain at half speed. Within ten minutes, we spotted a worn nylon gear slipping under load—a mechanical flaw disguised as a software bug.

Today, I still keep a broken pocket watch on my desk at home. It reminds me that progress rarely comes from rushing to replace what stops working. Sometimes the most important skill is slowing down enough to notice the tiny resistance keeping the whole system from moving forward.`,
  },
  {
    id: 'shelley-ambition',
    title: 'Isolation and Responsibility in Frankenstein',
    essayType: 'Literary Analysis',
    audienceLevel: 'Undergraduate',
    promptNote: 'Close-reading draft (strong thematic premise; needs specific textual citations and deeper analysis of the frame narrative).',
    text: `In Mary Shelley's Frankenstein, Victor Frankenstein's downfall is frequently interpreted as a cautionary tale about scientific hubris—the danger of humanity overstepping natural boundaries. Yet a closer look at the novel's narrative structure reveals that Victor's true moral failure occurs not in the laboratory, but in the moments immediately following his creation's awakening. Shelley uses the parallels between Victor and Robert Walton to argue that unchecked ambition becomes catastrophic only when paired with emotional isolation and an abdication of responsibility.

From the opening letters, Shelley establishes isolation as a warning sign rather than a badge of genius. Walton writes to his sister Margaret Saville from the Arctic ice that he has "no friend" to temper his reckless pursuit of glory, a confession that immediately mirrors Victor's years of self-imposed exile in Ingolstadt. When Victor assembles the creature, he cuts off correspondence with Elizabeth and his father, working in a "solitary chamber" that strips him of external moral accountability. Without community, scientific curiosity curdles into obsession.

The decisive turning point happens when the creature opens its "dull yellow eye." Rather than confronting the ethical weight of having brought a sentient being into the world, Victor flees in disgust, leaving his creation completely alone to decipher language, rejection, and pain. The creature's eventual turn toward violence is therefore not born of innate malice, as Victor claims, but of systematic abandonment. By framing the creature's eloquent plea in the middle of the novel, Shelley forces the reader to recognize that Victor's refusal to offer companionship—even more than his forbidden experiment—triggers the tragedy.

By the novel's end on the frozen sea, Walton's decision to turn his ship around demonstrates that Shelley's warning was never aimed at inquiry itself. Unlike Victor, Walton listens to his crew and chooses collective survival over solitary fame, proving that ambition remains redeemable so long as it stays anchored to human empathy.`,
  },
];
