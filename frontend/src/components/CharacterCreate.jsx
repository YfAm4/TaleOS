import React, { useState, useEffect } from 'react';


const SURVEY_QUESTIONS = [
  {
    part: "The First Veil — The Soul's Foundation",
    question: "1. The Sphinx's Toll\n\nThe Sphinx gazes through the veil of your champion's flesh and peers into the marrow of their soul. It names the shadow they carry. Which truth does it speak aloud?",
    options: [
      { text: "This soul believes itself tainted at the root — that no crusade, no confession, no act of perfect valor can scrub the flaw it fears lives inside it.", type: 1 },
      { text: "This soul dreads the day those it sacrificed everything for look past it, finally seeing nothing worth keeping.", type: 2 },
      { text: "This soul fears the silence of an unmarked grave — a life lived, unremarkable, erased before the ink dries on history.", type: 3 },
      { text: "This soul fears dissolving into the faceless tide — its singular, rare fire reduced to embers no different from any other wanderer's spark.", type: 4 },
      { text: "This soul fears the moment its knowledge fails it — left exposed, helpless, swallowed whole by a world too vast and savage to comprehend.", type: 5 },
      { text: "This soul fears the crossroads without a guide — one fateful wrong choice made alone, with no one to blame but itself.", type: 6 },
      { text: "This soul fears the cage above all else — bound by grief, by duty, by consequence — forever denied the horizon it was born to chase.", type: 7 },
      { text: "This soul fears surrender — to be rendered powerless, exposed, at the mercy of forces it cannot overpower, outwit, or outlast.", type: 8 },
      { text: "This soul fears that its very presence is a disturbance — that the peace it craves can only be preserved by making itself small enough to vanish.", type: 9 }
    ]
  },
  {
    part: "The Second Veil — The Shadow Path",
    question: "2. The Cursed Artifact\n\nThe ring does not kill. It simply strips away the armor. The Oracle watches as the darkness rises. What creature does your champion become when the shadow wins?",
    options: [
      { text: "A merciless inquisitor — riding out to purge every flaw and failing they witness, in strangers, in allies, in themselves, until nothing impure remains.", type: 1 },
      { text: "A phantom of generosity — weaving webs of obligation and sacrifice, ensuring those around them can never justify casting them aside.", type: 2 },
      { text: "A ruthless pragmatist who will break any oath, betray any bond, and spend any life if the prize of victory waits on the other side.", type: 3 },
      { text: "A wounded exile — becoming bitter and withdrawn, nursing the conviction that their rare soul is a curse the world was never worthy to understand.", type: 4 },
      { text: "A reclusive sage who disappears behind walls of scroll and stone — hoarding knowledge like a dragon guards gold, letting no one past the gates.", type: 5 },
      { text: "A desperate supplicant — clinging to companions, plagued by doubt, seeking constant reassurance that each choice was not the one that doomed them all.", type: 6 },
      { text: "A reckless hedonist — chasing sensation, spectacle, and escape at any cost, outrunning the stillness where the unbearable feelings live.", type: 7 },
      { text: "An unbound tyrant — dominating, intimidating, and crushing anything that dares to glimpse the wound beneath the iron exterior.", type: 8 },
      { text: "A hollow specter of themselves — withdrawn, numb, adrift — having surrendered their own will and voice to preserve a peace that serves no one.", type: 9 }
    ]
  },
  {
    part: "The Third Veil — The Radiant Path",
    question: "3. The God's Boon\n\nThe ancient evil falls. The deity descends and holds a mirror to the champion's highest self. The Oracle asks: what radiant soul looks back?",
    options: [
      { text: "A joyous, unshackled spirit — laughing freely, finally unburdened of the iron weight of standards no mortal was ever meant to carry alone.", type: 1 },
      { text: "A warmhearted healer who has learned at last to tend their own wounds as gently as those of every stranger they ever stopped to save.", type: 2 },
      { text: "A noble champion who finds greater glory in lifting their allies from the mud than in claiming any laurel, title, or tale for themselves.", type: 3 },
      { text: "A serene visionary — their great depth of feeling now a source of art and wonder, no longer a tide that drowns everything in its path.", type: 4 },
      { text: "A decisive guardian who steps out of the shadows and plants themselves between danger and those who cannot protect themselves.", type: 5 },
      { text: "A sovereign soul — trusting at last in their own counsel, no longer seeking prophecy, permission, or a second voice to act.", type: 6 },
      { text: "A devoted scholar — surrendering the endless hunger to experience everything for the profound, quiet joy of mastering one true thing deeply.", type: 7 },
      { text: "A magnanimous protector who wields great power with tenderness, becoming the shield of the vulnerable rather than the hammer of the weak.", type: 8 },
      { text: "A present, grounded force in the world — having learned that their peace does not require the erasure of their own voice, will, or fire.", type: 9 }
    ]
  },
  {
    part: "The Oracle's Gaze — Curiosity & Wonder",
    question: "4. The Glowing Monolith\n\nDeep in an uncharted ruin, your champion's torchlight falls upon an alien obelisk — humming with violet energy, utterly unlike anything in any tome. What do they do?",
    options: [
      { text: "They call for a ward-circle and counsel the party to leave. Arcane precedent exists for a reason, and the unknown has earned its caution.", trait: 'openness', value: 0 },
      { text: "They study it carefully from a measured distance — charting its aura and resonance, mapping its properties before committing to any course.", trait: 'openness', value: 1 },
      { text: "They press their palm flat to the stone without hesitation. The multiverse conceals its greatest secrets behind risk, and that is precisely the point.", trait: 'openness', value: 2 }
    ]
  },
  {
    part: "The Oracle's Gaze — Discipline & Order",
    question: "5. The War Camp\n\nThe party makes camp for the night in a dangerous forest. How does your champion prepare?",
    options: [
      { text: "They throw down their bedroll and close their eyes. Whatever comes will come — and they will deal with it when it does.", trait: 'conscientiousness', value: 0 },
      { text: "They set a basic perimeter, offer to take a middle watch, and keep their blade within arm's reach.", trait: 'conscientiousness', value: 1 },
      { text: "They spend an hour laying traps, sorting the inventory, sketching escape routes by candlelight, and drafting a precise watch rotation before sleeping.", trait: 'conscientiousness', value: 2 }
    ]
  },
  {
    part: "The Oracle's Gaze — Presence & Voice",
    question: "6. The Grand Tavern\n\nAfter a brutal campaign, the party arrives in the capital and enters a tavern packed wall to wall with loud patrons, music, and laughter. What does your champion do?",
    options: [
      { text: "They find the darkest corner booth available, pull their hood low, and spend the night in welcome solitude.", trait: 'extraversion', value: 0 },
      { text: "They share a drink with a few locals near the bar, staying close to their party and comfortable in the company of known faces.", trait: 'extraversion', value: 1 },
      { text: "They climb onto a table, buy a round for the entire hall, and begin recounting their greatest triumph to a roaring, delighted crowd.", trait: 'extraversion', value: 2 }
    ]
  },
  {
    part: "The Oracle's Gaze — Compassion & Creed",
    question: "7. The Beggar's Plea\n\nA destitute child approaches your champion on a cold street, hand outstretched, asking only for a few copper coins to survive the night. What does your champion do?",
    options: [
      { text: "They brush past without slowing. The road is hard for everyone, and sentiment is a luxury they cannot afford to carry.", trait: 'agreeableness', value: 0 },
      { text: "They drop a single copper into the child's palm — enough to help, not enough to invite further conversation.", trait: 'agreeableness', value: 1 },
      { text: "They kneel down, press a handful of gold into the child's hands, and offer to walk them somewhere warm and dry.", trait: 'agreeableness', value: 2 }
    ]
  },
  {
    part: "The Oracle's Gaze — Nerve & Tempering",
    question: "8. The Dragon's Roar\n\nA colossal Ancient Red Dragon lands directly in the path of your champion, its roar splitting stone and rattling bone. What moves through your champion in that moment?",
    options: [
      { text: "Ice-cold clarity. Their eyes are already scanning for structural weak points and calculating the optimal strike before the dust settles.", trait: 'neuroticism', value: 0 },
      { text: "A bolt of genuine fear — but their hand finds their weapon anyway, and they hold their ground.", trait: 'neuroticism', value: 1 },
      { text: "Their mind floods with every vivid, specific way this ends badly. Their hands are trembling. They are counting their sins.", trait: 'neuroticism', value: 2 }
    ]
  }
];

const SUGGESTION_MATRIX = {
  1: [
    { class: "Paladin", subclass: "Oath of Devotion", race: "Aasimar", classSynergy: "The Paladin class perfectly embodies your Type 1 drive for righteousness and High Conscientiousness, giving you strict oaths to uphold.", raceSynergy: "Aasimar's divine connection reinforces your desire for moral perfection and inner light.", tableRole: "A front-line defender and moral compass, providing burst healing and massive single-target damage against evil.", mechanics: { primaryStats: "STR, CHA", startingHP: "10 + CON", proficiencies: "All armor, shields, martial weapons", keyFeatures: "Divine Sense, Lay on Hands, Divine Smite" } },
    { class: "Cleric", subclass: "Order Domain", race: "Dwarf", classSynergy: "Order Clerics impose structure on chaos, perfectly aligning with your need to correct flaws in the world.", raceSynergy: "Dwarves are lawful and resilient, matching your structured and unyielding approach.", tableRole: "Battlefield commander and support, enabling allies to strike out of turn while holding the line.", mechanics: { primaryStats: "WIS, STR", startingHP: "8 + CON", proficiencies: "Heavy armor, shields, simple weapons", keyFeatures: "Voice of Authority, Spellcasting, Channel Divinity" } },
    { class: "Paladin", subclass: "Oath of the Crown", race: "Dragonborn", classSynergy: "Crown Paladins swear to the laws of civilization, matching your desire for a flawless, principled society.", raceSynergy: "Dragonborn's natural presence commands respect and enforces order.", tableRole: "A tank that draws aggro and protects the party through aura buffs and damage mitigation.", mechanics: { primaryStats: "STR, CHA", startingHP: "10 + CON", proficiencies: "All armor, shields, martial weapons", keyFeatures: "Champion Challenge, Divine Smite, Breath Weapon" } }
  ],
  2: [
    { class: "Cleric", subclass: "Life Domain", race: "Firbolg", classSynergy: "Life Clerics are the ultimate nurturers, mirroring your Type 2 desire to be needed and High Agreeableness.", raceSynergy: "Firbolgs are gentle giants who instinctively protect their communities.", tableRole: "The primary healer and buffer, keeping the entire party alive through the toughest encounters.", mechanics: { primaryStats: "WIS, CON", startingHP: "8 + CON", proficiencies: "Heavy armor, shields, simple weapons", keyFeatures: "Disciple of Life, Spellcasting, Firbolg Magic" } },
    { class: "Cleric", subclass: "Peace Domain", race: "Halfling", classSynergy: "Peace Domain thrives on forming deep bonds between allies, matching your focus on interpersonal connection.", raceSynergy: "Halflings are naturally sociable and lucky, making everyone around them feel safe.", tableRole: "Incredible damage mitigation and shared healing through the Emboldening Bond mechanic.", mechanics: { primaryStats: "WIS, DEX", startingHP: "8 + CON", proficiencies: "Light & medium armor, shields, simple weapons", keyFeatures: "Emboldening Bond, Spellcasting, Halfling Luck" } },
    { class: "Bard", subclass: "College of Glamour", race: "Half-Elf", classSynergy: "Glamour Bards use their charm to inspire and uplift, satisfying your High Extraversion and desire for appreciation.", raceSynergy: "Half-Elves are natural diplomats, bridging the gap between different peoples.", tableRole: "A charismatic support caster that reposition allies and provides massive temporary hit points.", mechanics: { primaryStats: "CHA, DEX", startingHP: "8 + CON", proficiencies: "Light armor, simple weapons, hand crossbows", keyFeatures: "Mantle of Inspiration, Spellcasting, Bardic Inspiration" } }
  ],
  3: [
    { class: "Warlock", subclass: "Hexblade", race: "Half-Elf", classSynergy: "Hexblades are driven by ambition and power, fitting your Type 3 desire for achievement and efficiency.", raceSynergy: "Half-Elves have the versatility and charisma to adapt to any situation, ensuring success.", tableRole: "A high-burst damage dealer that effortlessly blends martial prowess with arcane power.", mechanics: { primaryStats: "CHA, CON", startingHP: "8 + CON", proficiencies: "Medium armor, shields, martial weapons", keyFeatures: "Hexblade's Curse, Pact Magic, Charisma Attacks" } },
    { class: "Fighter", subclass: "Battle Master", race: "Human", classSynergy: "Battle Masters use tactical superiority to win, appealing to your Low Agreeableness and focus on tangible results.", raceSynergy: "Humans are ambitious and adaptable, perfect for a fast-tracked path to greatness.", tableRole: "A versatile martial combatant who controls the battlefield with precision maneuvers.", mechanics: { primaryStats: "STR or DEX", startingHP: "10 + CON", proficiencies: "All armor, shields, martial weapons", keyFeatures: "Combat Superiority, Action Surge, Second Wind" } },
    { class: "Bard", subclass: "College of Swords", race: "Human", classSynergy: "Swords Bards perform spectacular feats of martial skill, satisfying your need for an audience and visible success.", raceSynergy: "Humans' extra feat can be optimized for maximum combat efficiency.", tableRole: "A skirmisher and damage dealer who flourishes on the front lines while maintaining full spellcasting.", mechanics: { primaryStats: "DEX, CHA", startingHP: "8 + CON", proficiencies: "Medium armor, scimitars, simple weapons", keyFeatures: "Blade Flourish, Fighting Style, Spellcasting" } }
  ],
  4: [
    { class: "Rogue", subclass: "Phantom", race: "Tiefling", classSynergy: "Phantom Rogues embrace the macabre and unseen, aligning with your Type 4 High Openness and desire to be wholly unique.", raceSynergy: "Tieflings are natural outsiders, resonating with your feeling of being inherently different.", tableRole: "A deadly striker who dances between life and death, dealing necrotic damage and speaking to spirits.", mechanics: { primaryStats: "DEX, INT", startingHP: "8 + CON", proficiencies: "Light armor, simple weapons, hand crossbows", keyFeatures: "Sneak Attack, Whispers of the Dead, Cunning Action" } },
    { class: "Bard", subclass: "College of Whispers", race: "Changeling", classSynergy: "Whispers Bards manipulate emotions and secrets, fitting your deep emotional complexity and High Neuroticism.", raceSynergy: "Changelings physically reflect the shifting, multifaceted nature of your identity.", tableRole: "A social infiltrator and burst-damage caster who excels at psychological warfare.", mechanics: { primaryStats: "CHA, DEX", startingHP: "8 + CON", proficiencies: "Light armor, simple weapons", keyFeatures: "Psychic Blades, Words of Terror, Shapechanger" } },
    { class: "Rogue", subclass: "Soulknife", race: "Tiefling", classSynergy: "Manifesting your inner psyche into literal weapons perfectly matches your focus on your internal emotional state.", raceSynergy: "The Tiefling's infernal legacy adds a layer of tragic beauty to your psionic strikes.", tableRole: "An unparalleled skill monkey and ranged striker who never runs out of weapons or utility.", mechanics: { primaryStats: "DEX, INT", startingHP: "8 + CON", proficiencies: "Light armor, simple weapons, hand crossbows", keyFeatures: "Psychic Whispers, Psychic Blades, Sneak Attack" } }
  ],
  5: [
    { class: "Wizard", subclass: "Order of Scribes", race: "Vedalken", classSynergy: "The Wizard class's massive spellbook mirrors your Type 5 drive for encyclopedic competence and Low Extraversion.", raceSynergy: "The Vedalken race's 'Tireless Precision' complements your High Conscientiousness, ensuring mental perfection.", tableRole: "Unparalleled backline utility, ritual casting, and highly adaptable AoE damage.", mechanics: { primaryStats: "INT, CON", startingHP: "6 + CON", proficiencies: "Daggers, darts, slings, quarterstaffs", keyFeatures: "Wizardly Quill, Awakened Spellbook, Spellcasting" } },
    { class: "Artificer", subclass: "Alchemist", race: "Gnome", classSynergy: "Artificers solve problems through meticulous crafting, satisfying your need to understand the underlying mechanics of reality.", raceSynergy: "Gnomes possess natural cunning and an insatiable curiosity for how things work.", tableRole: "A brilliant support class that provides experimental elixirs, healing, and magical infusions.", mechanics: { primaryStats: "INT, CON", startingHP: "8 + CON", proficiencies: "Light & medium armor, shields, thieves' tools", keyFeatures: "Magical Tinkering, Experimental Elixir, Spellcasting" } },
    { class: "Wizard", subclass: "School of Divination", race: "Vedalken", classSynergy: "Diviners hoard the most powerful resource—knowledge of the future—appealing to your desire for absolute preparedness.", raceSynergy: "Vedalken's emotional detachment allows them to view the threads of fate objectively.", tableRole: "A controller who dictates the flow of battle by forcing enemies to fail crucial saving throws.", mechanics: { primaryStats: "INT, CON", startingHP: "6 + CON", proficiencies: "Daggers, darts, slings, quarterstaffs", keyFeatures: "Portent, Divination Savant, Spellcasting" } }
  ],
  6: [
    { class: "Fighter", subclass: "Cavalier", race: "Dwarf", classSynergy: "Cavaliers are the ultimate protectors, aligning with your Type 6 loyalty and desire to keep your trusted allies safe.", raceSynergy: "Dwarves are steadfast and reliable, the perfect anchor in an unpredictable world.", tableRole: "An immovable tank that punishes enemies for attacking your friends and locks down the front line.", mechanics: { primaryStats: "STR, CON", startingHP: "10 + CON", proficiencies: "All armor, shields, martial weapons", keyFeatures: "Unwavering Mark, Action Surge, Second Wind" } },
    { class: "Cleric", subclass: "Twilight Domain", race: "Hobgoblin", classSynergy: "Twilight Clerics find safety in the dark, providing constant temporary hitpoints to soothe your High Neuroticism and anxiety.", raceSynergy: "Hobgoblins thrive on teamwork and martial discipline, reinforcing your need for a secure structure.", tableRole: "The best defensive support in the game, providing massive proactive mitigation and flight.", mechanics: { primaryStats: "WIS, STR", startingHP: "8 + CON", proficiencies: "Heavy armor, shields, martial weapons", keyFeatures: "Twilight Sanctuary, Eyes of Night, Spellcasting" } },
    { class: "Paladin", subclass: "Oath of the Watchers", race: "Dwarf", classSynergy: "Watchers are constantly vigilant against extraplanar threats, matching your hyper-vigilance and preparedness for worst-case scenarios.", raceSynergy: "Dwarven resilience ensures you can withstand the bizarre effects of otherworldly foes.", tableRole: "A defensive aura-bot that boosts party initiative and excels at banishing supernatural threats.", mechanics: { primaryStats: "STR, CHA", startingHP: "10 + CON", proficiencies: "All armor, shields, martial weapons", keyFeatures: "Aura of the Sentinel, Channel Divinity, Divine Smite" } }
  ],
  7: [
    { class: "Bard", subclass: "College of Lore", race: "Satyr", classSynergy: "Lore Bards dabble in everything, perfectly satisfying your Type 7 desire to experience all the world has to offer (High Openness).", raceSynergy: "Satyrs are hedonistic revelers who refuse to be tied down by boring rules or low movement speed.", tableRole: "The ultimate skill monkey and magical dabbler, capable of stealing spells from any class list.", mechanics: { primaryStats: "CHA, DEX", startingHP: "8 + CON", proficiencies: "Light armor, 3 extra skills of any choice", keyFeatures: "Cutting Words, Additional Magical Secrets, Spellcasting" } },
    { class: "Rogue", subclass: "Swashbuckler", race: "Tabaxi", classSynergy: "Swashbucklers thrive on daring, mobility, and panache, matching your High Extraversion and Low Conscientiousness.", raceSynergy: "Tabaxi's Feline Agility allows you to sprint across the battlefield, ensuring you are never cornered or trapped.", tableRole: "A highly mobile skirmisher who isolates targets, deals massive sneak attack damage, and dances away.", mechanics: { primaryStats: "DEX, CHA", startingHP: "8 + CON", proficiencies: "Light armor, simple weapons, hand crossbows", keyFeatures: "Fancy Footwork, Rakish Audacity, Sneak Attack" } },
    { class: "Warlock", subclass: "The Genie", race: "Satyr", classSynergy: "Genie Warlocks gain power through a whimsical patron and get their own portable sanctuary, perfect for an escapist.", raceSynergy: "Satyr's magic resistance keeps you free from mental effects that would ruin your fun.", tableRole: "A versatile blaster and utility caster with incredible mobility and a literal escape hatch.", mechanics: { primaryStats: "CHA, DEX", startingHP: "8 + CON", proficiencies: "Light armor, simple weapons", keyFeatures: "Genie's Vessel, Pact Magic, Eldritch Invocations" } }
  ],
  8: [
    { class: "Barbarian", subclass: "Path of the Totem Warrior", race: "Orc", classSynergy: "Barbarians channel pure rage into physical dominance, aligning with your Type 8 desire to assert control and resist weakness.", raceSynergy: "Orcs are aggressive and durable, allowing you to push through pain and overwhelm your foes.", tableRole: "An unstoppable bruiser who absorbs massive amounts of damage while relentlessly pursuing the enemy.", mechanics: { primaryStats: "STR, CON", startingHP: "12 + CON", proficiencies: "Light & medium armor, shields, martial weapons", keyFeatures: "Rage, Unarmored Defense, Spirit Seeker" } },
    { class: "Paladin", subclass: "Oath of Conquest", race: "Goliath", classSynergy: "Conquest Paladins crush the will of their enemies, perfectly suiting your Low Agreeableness and desire to dominate.", raceSynergy: "Goliaths are massive and imposing, capable of shrugging off hits and striking fear into lesser beings.", tableRole: "A terrifying battlefield controller who locks enemies in place using the Frightened condition.", mechanics: { primaryStats: "STR, CHA", startingHP: "10 + CON", proficiencies: "All armor, shields, martial weapons", keyFeatures: "Conquering Presence, Aura of Conquest, Divine Smite" } },
    { class: "Barbarian", subclass: "Path of the Berserker", race: "Orc", classSynergy: "Berserkers embrace absolute frenzy, refusing to be charmed or frightened by anyone attempting to control them.", raceSynergy: "Orc's Aggressive trait ensures you can always close the distance and dictate the terms of engagement.", tableRole: "A straightforward, brutal melee striker immune to most forms of psychological crowd control.", mechanics: { primaryStats: "STR, CON", startingHP: "12 + CON", proficiencies: "Light & medium armor, shields, martial weapons", keyFeatures: "Frenzy, Mindless Rage, Reckless Attack" } }
  ],
  9: [
    { class: "Druid", subclass: "Circle of Dreams", race: "Firbolg", classSynergy: "Dreams Druids bring rest and respite, mirroring your Type 9 desire for inner peace and High Agreeableness.", raceSynergy: "Firbolgs are deeply attuned to nature and actively avoid unnecessary conflict.", tableRole: "A tranquil healer and utility caster who provides safe havens and incredible out-of-combat support.", mechanics: { primaryStats: "WIS, CON", startingHP: "8 + CON", proficiencies: "Light/medium armor (non-metal), shields", keyFeatures: "Balm of the Summer Court, Wild Shape, Spellcasting" } },
    { class: "Monk", subclass: "Way of the Open Hand", race: "Earth Genasi", classSynergy: "Monks seek harmony and balance, matching your desire to avoid disruption and maintain internal equilibrium.", raceSynergy: "Earth Genasi are grounded, sturdy, and unbothered by the chaos around them.", tableRole: "A disruptive skirmisher who uses minimal force to knock enemies prone, push them away, or stun them.", mechanics: { primaryStats: "DEX, WIS", startingHP: "8 + CON", proficiencies: "Simple weapons, shortswords", keyFeatures: "Martial Arts, Ki, Open Hand Technique" } },
    { class: "Druid", subclass: "Circle of the Shepherd", race: "Firbolg", classSynergy: "Shepherd Druids summon spirits to fight for them, allowing you to peacefully support from the backline (Low Extraversion).", raceSynergy: "Firbolg's ability to speak with animals makes you the ultimate harmonizer of the natural world.", tableRole: "A master summoner who floods the battlefield with beasts and bolsters them with powerful auras.", mechanics: { primaryStats: "WIS, CON", startingHP: "8 + CON", proficiencies: "Light/medium armor (non-metal), shields", keyFeatures: "Spirit Totem, Mighty Summoner, Spellcasting" } }
  ]
};

const ENNEAGRAM_PROFILES = {
  1: { name: "The Reformer", description: "A soul forged in the fires of conviction. You are driven by an unyielding crusade to purge the world of its flaws, bound by strict moral oaths that serve as both your shield and your heaviest burden." },
  2: { name: "The Helper", description: "A soul rooted in the lifespring of sacrifice. You draw your strength from tending to the wounds of others, forging unbreakable bonds that ensure you are never truly fighting alone." },
  3: { name: "The Achiever", description: "A soul carved from pure ambition. You view the battlefield as a stage and victory as the only currency that matters, relentlessly optimizing yourself for absolute triumph." },
  4: { name: "The Individualist", description: "A soul wandering the edges of the map. You draw power from your own profound emotional depths and tragic beauty, walking paths that others are too afraid to tread." },
  5: { name: "The Investigator", description: "A soul fortified by the walls of the mind. You view reality as a puzzle to be mastered, hoarding knowledge and arcane secrets to ensure you are never caught unprepared." },
  6: { name: "The Loyalist", description: "A soul anchored in the storm. You are fiercely protective of your chosen kin and hyper-vigilant against the darkness, serving as the immovable wall between your allies and the abyss." },
  7: { name: "The Enthusiast", description: "A soul fueled by the boundless horizon. You refuse to be caged by stagnation or despair, dancing through chaos with an insatiable hunger for new experiences and thrilling escapes." },
  8: { name: "The Challenger", description: "A soul forged in iron and defiance. You refuse to be dominated by any mortal or supernatural force, channeling your indomitable will into physical prowess and terrifying authority." },
  9: { name: "The Peacemaker", description: "A soul seeking the eye of the hurricane. You strive for internal harmony and external tranquility, using magic and grounded strength to neutralize threats before they can disrupt the balance." }
};

import FeatureTooltip from './FeatureTooltip';

function SynergyCard({ suggestion, isSelected, onSelect }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={`p-5 rounded-xl border transition-all duration-300 backdrop-blur-md overflow-hidden ${isSelected ? 'border-indigo-400 bg-indigo-900/30 shadow-[0_0_15px_rgba(99,102,241,0.5)]' : 'border-white/10 bg-black/40 hover:border-white/30'}`}>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center cursor-pointer gap-4" onClick={() => setExpanded(!expanded)}>
        <div>
          <h3 className="text-xl font-bold text-white flex items-center gap-2 flex-wrap">
            {suggestion.class} 
            <span className="text-indigo-300 font-light text-sm bg-indigo-900/40 px-2 py-0.5 rounded-full border border-indigo-500/30">
              {suggestion.subclass}
            </span>
          </h3>
          <p className="text-gray-400 text-sm mt-1">Race: <span className="text-gray-300"><FeatureTooltip name={suggestion.race} /></span></p>
        </div>
        <div className="flex items-center gap-4 w-full sm:w-auto justify-end">
          <button 
            onClick={(e) => { e.stopPropagation(); onSelect(); }}
            className={`px-6 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors ${isSelected ? 'bg-indigo-500 text-white shadow-[0_0_10px_rgba(99,102,241,0.6)]' : 'bg-white/10 text-gray-300 hover:bg-white/20'}`}
          >
            {isSelected ? 'Selected' : 'Select'}
          </button>
          <svg className={`w-5 h-5 text-gray-400 transition-transform ${expanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
        </div>
      </div>
      
      {expanded && (
        <div className="mt-5 pt-5 border-t border-white/10 space-y-4 text-sm text-gray-300">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-black/30 p-4 rounded-lg border border-white/5">
              <strong className="text-indigo-300 block mb-1 text-base">Class Synergy</strong> 
              {suggestion.classSynergy}
            </div>
            <div className="bg-black/30 p-4 rounded-lg border border-white/5">
              <strong className="text-indigo-300 block mb-1 text-base">Race Synergy</strong> 
              {suggestion.raceSynergy}
            </div>
          </div>

          <div className="bg-black/30 p-4 rounded-lg border border-white/5">
            <strong className="text-amber-300 block mb-1 text-base">Table Role</strong> 
            {suggestion.tableRole}
          </div>

          <div className="bg-indigo-900/20 p-4 rounded-lg border border-indigo-500/20">
            <strong className="text-indigo-200 block mb-3 text-base flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path></svg>
              Mechanical Profile
            </strong> 
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <span className="block text-xs text-indigo-400 uppercase tracking-wider mb-1">Key Stats</span>
                <span className="text-white font-mono">{suggestion.mechanics.primaryStats}</span>
              </div>
              <div>
                <span className="block text-xs text-indigo-400 uppercase tracking-wider mb-1">Base HP</span>
                <span className="text-white font-mono">{suggestion.mechanics.startingHP}</span>
              </div>
              <div className="col-span-2">
                <span className="block text-xs text-indigo-400 uppercase tracking-wider mb-1">Proficiencies</span>
                <span className="text-gray-300">{suggestion.mechanics.proficiencies}</span>
              </div>
              <div className="col-span-2 sm:col-span-4 border-t border-white/10 pt-3 mt-1">
                <span className="block text-xs text-indigo-400 uppercase tracking-wider mb-1">Core Features</span>
                <span className="text-amber-200/90 flex flex-wrap gap-2">
                  {suggestion.mechanics.keyFeatures.split(',').map((f, i, arr) => (
                    <React.Fragment key={i}>
                      <FeatureTooltip name={f.trim()} />
                      {i < arr.length - 1 && <span className="text-gray-500">,</span>}
                    </React.Fragment>
                  ))}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CharacterCreate({ username, pin, onCreated, onCancel, onLogout }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({
    enneagramCounts: {1:0, 2:0, 3:0, 4:0, 5:0, 6:0, 7:0, 8:0, 9:0},
    bigFive: {
      openness: 1, conscientiousness: 1, extraversion: 1, agreeableness: 1, neuroticism: 1
    }
  });
  
  const [profile, setProfile] = useState(null);
  const [name, setName] = useState('');
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // No pre-auth check needed here — new users won't have credentials yet.
  // Credentials are only set on first character submission.

  const handleAnswer = (option) => {
    const newAnswers = { ...answers };
    if (step < 3) {
      newAnswers.enneagramCounts[option.type] += 1;
    } else {
      newAnswers.bigFive[option.trait] = option.value;
    }
    setAnswers(newAnswers);

    if (step < SURVEY_QUESTIONS.length - 1) {
      setStep(step + 1);
    } else {
      generateProfile(newAnswers);
    }
  };

  const generateProfile = (finalAnswers) => {
    // Find highest Enneagram
    let highestType = 5; // fallback
    let maxCount = -1;
    for (let i = 1; i <= 9; i++) {
      if (finalAnswers.enneagramCounts[i] > maxCount) {
        maxCount = finalAnswers.enneagramCounts[i];
        highestType = i;
      }
    }
    setProfile({ type: highestType, traits: finalAnswers.bigFive });
    setStep(step + 1); // move to results
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !profile) return;
    
    setIsSubmitting(true);
    const suggestion = SUGGESTION_MATRIX[profile.type][selectedSuggestionIndex];

    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/characters`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          pin,
          name,
          character_class: suggestion.class,
          character_subclass: suggestion.subclass,
          character_race: suggestion.race,
          apfe_type: profile.type.toString()
        })
      });

      if (!res.ok) throw new Error('Failed to synchronize operative.');
      
      onCreated();
    } catch (err) {
      alert(err.message);
      setIsSubmitting(false);
    }
  };

  const renderSurvey = () => {
    const q = SURVEY_QUESTIONS[step];
    return (
      <div className="glass-panel w-full max-w-5xl p-6 sm:p-8 relative overflow-hidden transition-all duration-500 mx-auto bg-black/60 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl flex flex-col justify-center">
        <div className="mb-4 sm:mb-6 font-mono text-xs text-indigo-400 tracking-widest flex justify-between uppercase">
          <span>{q.part}</span>
          <span>Trial {step + 1} of VIII</span>
        </div>
        
        <h2 className="text-xl sm:text-2xl text-white font-light mb-4 sm:mb-6 leading-relaxed whitespace-pre-wrap">
          {q.question}
        </h2>

        <div className={q.options.length > 3 ? "grid grid-cols-1 md:grid-cols-3 gap-3" : "flex flex-col gap-3"}>
          {q.options.map((opt, i) => (
            <button
              key={i}
              onClick={() => handleAnswer(opt)}
              className="w-full h-full text-left p-3 sm:p-4 rounded-xl border border-white/5 bg-white/5 hover:bg-indigo-900/40 hover:border-indigo-400/50 transition-all duration-300 text-gray-300 text-sm sm:text-base leading-snug flex items-start"
            >
              {opt.text}
            </button>
          ))}
        </div>
        
        <div className="mt-6 pt-4 border-t border-white/10 flex justify-between">
           <button onClick={onCancel} className="text-gray-500 hover:text-white font-mono text-xs uppercase transition-colors">Forsake the Ritual</button>
        </div>
      </div>
    );
  };

  const renderResults = () => {
    const suggestions = SUGGESTION_MATRIX[profile.type];
    
    return (
      <div className="glass-panel w-full max-w-4xl p-8 relative overflow-hidden transition-all duration-500 mx-auto bg-black/60 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl">
        <div className="mb-4 font-mono text-xs text-indigo-400 tracking-widest text-center uppercase">
          APFE SOUL CASTER // PROFILE RESOLVED
        </div>
        
        <div className="text-center mb-10">
          <h2 className="text-4xl text-white font-bold mb-4">
            {ENNEAGRAM_PROFILES[profile.type].name}
          </h2>
          <p className="text-indigo-200/80 italic max-w-2xl mx-auto mb-6 text-lg">
            "{ENNEAGRAM_PROFILES[profile.type].description}"
          </p>
          <div className="w-16 h-px bg-indigo-500/50 mx-auto mb-6"></div>
          <p className="text-gray-400 max-w-2xl mx-auto leading-relaxed">
            The Oracle has read the marrow of this soul. Behold the paths written in its stars.
            Study your fated matrix and forge your destiny.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 mb-8">
          {suggestions.map((sug, idx) => (
            <SynergyCard 
              key={idx}
              suggestion={sug}
              isSelected={selectedSuggestionIndex === idx}
              onSelect={() => setSelectedSuggestionIndex(idx)}
            />
          ))}
        </div>

        <form onSubmit={handleSubmit} className="bg-black/40 p-6 rounded-xl border border-white/10 flex flex-col sm:flex-row gap-6 items-end">
          <div className="flex-1 w-full">
            <label className="block text-xs font-mono text-gray-400 uppercase mb-2">Designate Character Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="glass-input w-full bg-white/5 border border-white/10 rounded-lg p-4 text-white font-mono focus:outline-none focus:border-indigo-400 focus:shadow-[0_0_10px_rgba(99,102,241,0.5)] transition-all"
              placeholder="e.g. Kaelen Shadowweaver"
              autoFocus
              required
            />
          </div>
          
          <div className="flex gap-4 w-full sm:w-auto">
            <button type="button" onClick={onCancel} className="glass-button px-6 py-4 rounded-lg border border-white/10 text-gray-300 hover:bg-white/5 transition-colors">
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={isSubmitting || !name.trim()}
              className={`glass-button px-8 py-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-all ${isSubmitting ? 'opacity-50 cursor-not-allowed' : 'shadow-[0_0_15px_rgba(99,102,241,0.4)]'}`}
            >
              {isSubmitting ? 'Manifesting...' : 'Finalize Profile'}
            </button>
          </div>
        </form>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black/90 p-4">
        <div className="text-center font-mono text-indigo-400 animate-pulse">Verifying credentials...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black/90 p-4">
        <div className="w-full max-w-md glass-panel p-8 text-center border border-red-500/20 bg-red-500/5 rounded-2xl shadow-2xl">
          <h2 className="text-2xl text-red-500 font-bold mb-4">Authentication Error</h2>
          <p className="text-gray-300 mb-6 font-mono">{error}</p>
          <button onClick={onLogout} className="glass-button w-full bg-red-900/20 text-red-300 hover:bg-red-900/40">
            Return to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex py-12 justify-center bg-black/90 p-4 relative overflow-y-auto">
      <div className="w-full max-w-4xl">
        {step < SURVEY_QUESTIONS.length ? renderSurvey() : renderResults()}
      </div>
    </div>
  );
}
