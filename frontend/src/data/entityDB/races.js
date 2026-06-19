export const races = {
  "Aasimar": { 
    category: "Race", 
    description: "Flavor: Mortals who carry a spark of the Upper Planes within their souls. Called to serve as champions of the gods, they walk between mortal frailty and celestial power.\n\nMechanics: Aasimar gain Resistance to necrotic and radiant damage. They can heal wounds with a touch and conjure celestial light.\n\nTactics: Use your Healing Hands to restore Action Points or health to fallen allies. Your Resistance allows you to push into enemy lines against undead or radiant-wielding foes with less risk.", 
    stats: { "CHA": "+2" }, size: "Medium", speed: "30 ft.", 
    features: ["Darkvision", "Celestial Resistance", "Healing Hands", "Light Bearer"] 
  },
  "Dwarf": { 
    category: "Race", 
    description: "Flavor: Bold and hardy, known as skilled warriors, miners, and workers of stone and metal.\n\nMechanics: Dwarves have Advantage on saving throws against poison and Resistance to poison damage. Their combat training grants proficiency with various axes and hammers.\n\nTactics: Capitalize on Dwarven Resilience by holding positions in hazardous areas. Their stout nature makes them excellent front-line defenders capable of weathering sustained attacks.", 
    stats: { "CON": "+2" }, size: "Medium", speed: "25 ft.", 
    features: ["Darkvision", "Dwarven Resilience", "Dwarven Combat Training"] 
  },
  "Dragonborn": { 
    category: "Race", 
    description: "Flavor: Dragonborn look very much like dragons standing erect in humanoid form, proudly tracing their lineage back to ancient wyrms.\n\nMechanics: They possess a Breath Weapon corresponding to their draconic ancestry and gain Resistance to the damage type associated with it.\n\nTactics: Position yourself to catch multiple enemies in your Breath Weapon without hitting allies. Use your natural Resistance to absorb elemental attacks that would devastate other party members.", 
    stats: { "STR": "+2", "CHA": "+1" }, size: "Medium", speed: "30 ft.", 
    features: ["Draconic Ancestry", "Breath Weapon", "Damage Resistance"] 
  },
  "Firbolg": { 
    category: "Race", 
    description: "Flavor: Firbolg are fey-oriented half-giants who prefer peaceful lives hidden within ancient forests.\n\nMechanics: They can cast certain spells to disguise themselves or detect magic, and can momentarily turn invisible using Hidden Step.\n\nTactics: Use Hidden Step to break Line of Sight or gain Advantage on your next strike. Their Powerful Build allows them to handle heavier battlefield objects.", 
    stats: { "WIS": "+2", "STR": "+1" }, size: "Medium", speed: "30 ft.", 
    features: ["Firbolg Magic", "Hidden Step", "Powerful Build", "Speech of Beast and Leaf"] 
  },
  "Halfling": { 
    category: "Race", 
    description: "Flavor: The comforts of home are the goals of most halflings' lives, but some are driven by wanderlust or a desire to protect their communities.\n\nMechanics: Halflings are Lucky, allowing them to reroll natural 1s. They have Advantage against being frightened and can move through the space of larger creatures.\n\nTactics: Dart between towering enemies using Halfling Nimbleness to reach optimal Flanking positions. Your Lucky trait significantly reduces the chance of Critical Misses during crucial turns.", 
    stats: { "DEX": "+2" }, size: "Small", speed: "25 ft.", 
    features: ["Lucky", "Brave", "Halfling Nimbleness"] 
  },
  "Half-Elf": { 
    category: "Race", 
    description: "Flavor: Walking in two worlds but truly belonging to neither, Half-Elves combine the ambition of humans with the refined grace of elves.\n\nMechanics: They gain Advantage on saving throws against being charmed and cannot be put to sleep by magic. They also gain proficiency in two extra skills.\n\nTactics: Leverage your Skill Versatility outside of combat, and use your Fey Ancestry to act as a reliable anchor against mind-altering magic that might otherwise disable key party members.", 
    stats: { "CHA": "+2", "ANY": "+1 (x2)" }, size: "Medium", speed: "30 ft.", 
    features: ["Darkvision", "Fey Ancestry", "Skill Versatility"] 
  },
  "Human": { 
    category: "Race", 
    description: "Flavor: Whatever drives them, humans are the innovators, the achievers, and the pioneers of the worlds, infinitely adaptable and ambitious.\n\nMechanics: Humans gain a +1 bonus to all ability scores, making them well-rounded in all situations.\n\nTactics: Humans excel in diverse roles. Use your broad stat boosts to fill any gap in the party composition, whether securing Flanking bonuses in melee or laying down Overwatch from afar.", 
    stats: { "ANY": "+1 (All)" }, size: "Medium", speed: "30 ft.", 
    features: [] 
  },
  "Tiefling": { 
    category: "Race", 
    description: "Flavor: To be greeted with stares and whispers, to suffer violence and insult on the street—Tieflings bear the mark of an ancient infernal bloodline.\n\nMechanics: They possess Resistance to fire damage and can cast innate infernal magic as they level up.\n\nTactics: Wade through burning terrain or bait fire-based attacks, utilizing your Resistance to mitigate damage. Use your Infernal Legacy spells to control the battlefield or strike from unexpected angles.", 
    stats: { "CHA": "+2", "INT": "+1" }, size: "Medium", speed: "30 ft.", 
    features: ["Darkvision", "Hellish Resistance", "Infernal Legacy"] 
  },
  "Changeling": { 
    category: "Race", 
    description: "Flavor: Changelings can shift their faces and forms with a thought, blending into any society or escaping any pursuit.\n\nMechanics: They can completely alter their physical appearance. They also gain proficiencies in socially oriented skills.\n\nTactics: While their main strengths lie in infiltration and deception, in combat they can seamlessly swap roles. Use your adaptable nature to secure optimal tactical positioning before combat begins.", 
    stats: { "CHA": "+2", "ANY": "+1" }, size: "Medium", speed: "30 ft.", 
    features: ["Shapechanger", "Changeling Instincts"] 
  },
  "Vedalken": { 
    category: "Race", 
    description: "Flavor: Nothing is perfect, but vedalken believe that a perfect society is attainable through rational thought, careful study, and persistent iteration.\n\nMechanics: They possess Advantage on all Intelligence, Wisdom, and Charisma saving throws against magic, and gain proficiency with tools and skills of their choice.\n\nTactics: Act as the party's bulwark against magical crowd control. Your Advantage on mental saving throws means you can reliably hold strategic points without succumbing to fear or charm.", 
    stats: { "INT": "+2", "WIS": "+1" }, size: "Medium", speed: "30 ft.", 
    features: ["Vedalken Dispassion", "Tireless Precision", "Partially Amphibious"] 
  },
  "Gnome": { 
    category: "Race", 
    description: "Flavor: A constant hum of busy activity pervades the warrens and neighborhoods where gnomes form their close-knit communities, tinkering with magic and machinery.\n\nMechanics: Gnomes have Advantage on all Intelligence, Wisdom, and Charisma saving throws against magic.\n\nTactics: Similar to Vedalken, use your Gnome Cunning to shrug off magical conditions. Their small size makes finding Cover easier, allowing them to provide safe Overwatch from behind low obstacles.", 
    stats: { "INT": "+2" }, size: "Small", speed: "25 ft.", 
    features: ["Darkvision", "Gnome Cunning"] 
  },
  "Hobgoblin": { 
    category: "Race", 
    description: "Flavor: War is the lifeblood of hobgoblins. Its glories are the dreams that inspire them, organized into strictly martial legions.\n\nMechanics: They possess Martial Training for various weapons. Their Saving Face trait allows them to add bonuses to failed rolls based on nearby allies.\n\nTactics: Stay in tight formation. The more allies within Line of Sight, the more powerful your Saving Face trait becomes, allowing you to turn a missed attack or failed save into a critical success.", 
    stats: { "CON": "+2", "INT": "+1" }, size: "Medium", speed: "30 ft.", 
    features: ["Darkvision", "Martial Training", "Saving Face"] 
  },
  "Satyr": { 
    category: "Race", 
    description: "Flavor: Satyrs are raucous fey that romp through the wild places of the world, driven by curiosity, hedonism, and an unending desire for revelry.\n\nMechanics: They have Advantage on saving throws against spells and magical effects, and their powerful legs grant them enhanced Movement options and unarmed strikes.\n\nTactics: Use Mirthful Leaps to bypass Difficult Terrain and secure high-ground Advantage. Their Magic Resistance ensures they remain highly mobile and unhindered by enemy spellcasters.", 
    stats: { "CHA": "+2", "DEX": "+1" }, size: "Medium", speed: "35 ft.", 
    features: ["Fey", "Ram", "Magic Resistance", "Mirthful Leaps"] 
  },
  "Tabaxi": { 
    category: "Race", 
    description: "Flavor: Hailing from a strange and distant land, wandering tabaxi are catlike humanoids driven by an insatiable curiosity to collect artifacts and lore.\n\nMechanics: They possess natural climbing speeds, sharp claws for unarmed strikes, and the ability to double their speed for a turn via Feline Agility.\n\nTactics: Feline Agility is the ultimate positioning tool. Activate it to close immense gaps, execute an Opportunity Attack on a fleeing priority target, or establish flanking on the backline.", 
    stats: { "DEX": "+2", "CHA": "+1" }, size: "Medium", speed: "30 ft.", 
    features: ["Darkvision", "Feline Agility", "Cat's Claws", "Cat's Talent"] 
  },
  "Orc": { 
    category: "Race", 
    description: "Flavor: Orcs live a life of brutal survival, honoring their violent gods through displays of raw strength, stamina, and martial prowess.\n\nMechanics: They can move toward enemies as a bonus action, carry significantly more weight, and possess innate survival intuitions.\n\nTactics: Aggressive movement allows you to close distance rapidly without burning your main Action Point. Pair this with Powerful Build to physically dominate the frontline and punish enemies attempting to retreat.", 
    stats: { "STR": "+2", "CON": "+1" }, size: "Medium", speed: "30 ft.", 
    features: ["Darkvision", "Aggressive", "Primal Intuition", "Powerful Build"] 
  },
  "Goliath": { 
    category: "Race", 
    description: "Flavor: Goliaths are towering wanderers, as harsh and unforgiving as the mountains they call home, competing constantly to prove their worth.\n\nMechanics: They can use Stone's Endurance to shrug off damage as a reaction, and naturally acclimate to high altitudes and cold climates.\n\nTactics: Use Stone's Endurance to survive a Critical Hit that would normally be fatal. Your towering presence makes you an ideal anchor for allies to rally around while holding chokepoints.", 
    stats: { "STR": "+2", "CON": "+1" }, size: "Medium", speed: "30 ft.", 
    features: ["Natural Athlete", "Stone's Endurance", "Powerful Build", "Mountain Born"] 
  },
  "Earth Genasi": { 
    category: "Race", 
    description: "Flavor: Earth genasi inherit some of the solid control and stubborn might of their earth elemental heritage, possessing skin of stone or crystal.\n\nMechanics: They can move across difficult terrain made of earth or stone without expending extra Movement, and can cast Pass without Trace.\n\nTactics: Turn the battlefield to your advantage. While enemies struggle through Difficult Terrain, you can traverse it freely to establish Flanking routes or retreat to unbreakable Cover.", 
    stats: { "CON": "+2", "STR": "+1" }, size: "Medium", speed: "30 ft.", 
    features: ["Earth Walk", "Merge with Stone"] 
  }
};
