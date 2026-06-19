export const classes = {
  // Paladin
  "Divine Sense": {
    category: "Class Feature",
    activation: "Action",
    flavor: "You open your mind to the celestial and infernal currents of the world, sensing the presence of profound good or unfathomable evil.",
    mechanics: "Until the end of your next turn, you know the location of any celestial, fiend, or undead within 60 feet of you that is not behind total cover.",
    tactics: "Use out of combat to sweep suspicious rooms for hidden vampires, invisible fiends, or disguised angels before walking into a trap."
  },
  "Lay on Hands": {
    category: "Class Feature",
    activation: "Action",
    flavor: "Channeling pure holy light through your fingertips, you knit flesh and purge sickness from those you touch.",
    mechanics: "You have a pool of healing power that replenishes on a long rest. As an action, touch a creature and draw from the pool to restore hit points, or spend 5 points to cure a disease or poison.",
    tactics: "In combat, spend just 1 point to bring an unconscious ally back to 1 HP. Save the massive dumps of healing for between fights."
  },
  "Divine Smite": {
    category: "Class Feature",
    activation: "On Hit",
    flavor: "Your weapon flares with blinding, righteous fury as it strikes, obliterating the unholy with concussive force.",
    mechanics: "When you hit a creature with a melee weapon attack, you can expend one spell slot to deal radiant damage in addition to the weapon's damage.",
    tactics: "Save your spell slots for critical hits; since you choose to Smite after seeing the roll, a crit will double the Smite damage dice as well!"
  },
  "Champion Challenge": {
    category: "Subclass Feature",
    activation: "Bonus Action",
    flavor: "You roar a challenge that echoes with divine weight, compelling your enemies to face you or perish as cowards.",
    mechanics: "You issue a challenge forcing creatures of your choice within 30 feet to make a Wisdom saving throw. On a failure, they can't willingly move more than 30 feet away from you.",
    tactics: "Lock down mobile skirmishers or archers so they cannot kite your frontline. Keeps enemies trapped in range of your melee attacks."
  },
  "Aura of the Sentinel": {
    category: "Subclass Feature",
    activation: "Passive",
    flavor: "Your unwavering vigilance radiates outward, sharpening the reflexes and awareness of everyone near you.",
    mechanics: "You emit a 10-foot aura. You and allies within the aura gain a bonus to initiative rolls equal to your Charisma modifier.",
    tactics: "Stick close to your party before kicking down a door. Winning the initiative roll is half the battle, allowing you to establish control before the enemy acts."
  },
  "Conquering Presence": {
    category: "Subclass Feature",
    activation: "Action",
    flavor: "You channel a terrifying, overbearing power that crushes the resolve of your foes.",
    mechanics: "Force creatures of your choice within 30 feet to make a Wisdom saving throw or become frightened of you for 1 minute.",
    tactics: "Combines devastatingly with Aura of Conquest. Frightened enemies will be frozen in place, unable to approach or flee."
  },
  "Aura of Conquest": {
    category: "Subclass Feature",
    activation: "Passive",
    flavor: "Your sheer, domineering presence paralyses enemies with dread, physically harming them as their minds break.",
    mechanics: "Frightened enemies within 10 feet of you have their speed reduced to 0 and take psychic damage equal to half your paladin level at the start of their turns.",
    tactics: "The cornerstone of a Conquest Paladin. Fear your enemies, stand next to them, and poke them to death while they helplessly suffer."
  },

  // Cleric
  "Voice of Authority": {
    category: "Subclass Feature",
    activation: "Passive",
    flavor: "Your commands carry the weight of divine law, instinctively spurring your allies into immediate action.",
    mechanics: "When you cast a spell of 1st level or higher on an ally, that ally can use their reaction immediately after the spell to make one weapon attack.",
    tactics: "Target your party's Rogue with healing or buff spells. The reaction attack happens on your turn, allowing the Rogue to trigger Sneak Attack a second time in the same round!"
  },
  "Channel Divinity": {
    category: "Class Feature",
    activation: "Action",
    flavor: "You become a direct conduit for your deity's power, unleashing miracles upon the mortal plane.",
    mechanics: "Expend a use of Channel Divinity to fuel a magical effect like Turn Undead or a domain-specific power. Recharges on a short or long rest.",
    tactics: "Don't hoard these uses. Since they come back on a short rest, use them aggressively to swing encounters in your favor early on."
  },
  "Disciple of Life": {
    category: "Subclass Feature",
    activation: "Passive",
    flavor: "Your profound connection to the energies of life itself makes your healing magic exceptionally potent.",
    mechanics: "Whenever you use a spell of 1st level or higher to restore hit points to a creature, the creature regains additional hit points equal to 2 + the spell's level.",
    tactics: "Makes low-level healing spells like Healing Word much more efficient, turning you into a highly reliable combat medic."
  },
  "Emboldening Bond": {
    category: "Subclass Feature",
    activation: "Action",
    flavor: "You forge an ethereal chain of camaraderie between allies, allowing them to draw strength from one another.",
    mechanics: "Bond a number of creatures equal to your proficiency bonus. Once per turn, a bonded creature can add a d4 to an attack roll, ability check, or saving throw.",
    tactics: "An incredible buff that stacks with Bless. Use it on your primary attackers and those concentrating on important spells to ensure they never fail."
  },
  "Twilight Sanctuary": {
    category: "Subclass Feature",
    activation: "Action",
    flavor: "You summon a sphere of comforting twilight that soothes wounds and banishes the terrors of the dark.",
    mechanics: "Create a 30-foot aura for 1 minute. When an ally ends their turn in it, you can grant them temporary hit points or end one charmed/frightened condition on them.",
    tactics: "One of the strongest defensive features in the game. The massive, regenerating pool of temporary hit points drastically reduces the party's need for healing."
  },
  "Eyes of Night": {
    category: "Subclass Feature",
    activation: "Passive",
    flavor: "Your eyes adjust to absolute pitch-blackness, piercing the darkest shadows with perfect clarity.",
    mechanics: "You gain darkvision with a range of 300 feet. You can also share this darkvision with willing creatures for 1 hour.",
    tactics: "Share with the entire party before entering a dungeon. Eliminates the need for torches, allowing for perfect stealth and long-range ambushes in the dark."
  },

  // Bard
  "Mantle of Inspiration": {
    category: "Subclass Feature",
    activation: "Bonus Action",
    flavor: "You weave a wondrous appearance from fey magic, enchanting your allies to move with impossible grace.",
    mechanics: "Expend one use of Bardic Inspiration to grant temporary HP to a number of creatures. They can then immediately use their reaction to move their speed without provoking opportunity attacks.",
    tactics: "An ultimate repositioning tool. Use it to instantly rescue squishy casters from melee combat or launch your heavy hitters straight to the enemy backline."
  },
  "Bardic Inspiration": {
    category: "Class Feature",
    activation: "Bonus Action",
    flavor: "You strum a vibrant chord or utter a rousing battle cry, instilling your allies with supernatural confidence.",
    mechanics: "Expend a use of Bardic Inspiration to give a creature a Bardic Inspiration die (d6). Within the next 10 minutes, they can roll the die and add the number to one ability check, attack roll, or saving throw.",
    tactics: "Best used preemptively on your heavy hitters before they attack, or on squishy targets to help them pass crucial saving throws against magic."
  },
  "Blade Flourish": {
    category: "Subclass Feature",
    activation: "On Hit",
    flavor: "You turn combat into a deadly dance, spinning and striking with dazzling, deceptive speed.",
    mechanics: "Whenever you take the Attack action, your walking speed increases by 10 feet. If a weapon attack hits, you can expend one Bardic Inspiration to deal extra damage and gain a secondary effect, like boosting your AC.",
    tactics: "Defensive Flourish is incredible. The massive AC boost can make you nearly untouchable for a round while you dish out respectable melee damage."
  },
  "Words of Terror": {
    category: "Subclass Feature",
    activation: "Action",
    flavor: "You whisper innocent-sounding words laced with insidious, mind-altering magic that seeps into the victim's psyche.",
    mechanics: "Speak to a creature alone for 1 minute to force a Wisdom saving throw. On a failure, the target is frightened of you or another creature of your choice for 1 hour.",
    tactics: "Use out of combat to separate guards, interrogate prisoners, or sow discord among enemy ranks without triggering open hostility."
  },
  "Cutting Words": {
    category: "Subclass Feature",
    activation: "Reaction",
    flavor: "A string of biting insults laced with subtle enchantments saps the competence and confidence of your foes.",
    mechanics: "When a creature you can see within 60 feet makes an attack roll, ability check, or damage roll, expend one Bardic Inspiration use to roll the die and subtract the result from their total.",
    tactics: "Keep this Reaction ready to turn an enemy's devastating critical hit into a miss, or to reduce the damage of a nasty area-of-effect spell."
  },
  "Additional Magical Secrets": {
    category: "Subclass Feature",
    activation: "Passive",
    flavor: "Your relentless pursuit of esoteric lore has uncovered secrets usually guarded by rival spellcasting traditions.",
    mechanics: "At 6th level, learn two spells of your choice from any class's spell list. These spells count as bard spells for you.",
    tactics: "Select gap-filling spells. Counterspell or Fireball are classic choices that significantly enhance your utility or area damage."
  },
  
  // Warlock
  "Hexblade's Curse": {
    category: "Subclass Feature",
    activation: "Bonus Action",
    flavor: "You bind your dark patron's malice to a foe, marking them for death with a shadowy, spectral brand.",
    mechanics: "Curse a creature within 30 feet for 1 minute. You gain a bonus to damage rolls against them, your attacks critically hit on a 19 or 20, and you regain hit points when they die.",
    tactics: "Apply this immediately to high-health targets or bosses. The expanded critical range pairs perfectly with multi-hit spells like Eldritch Blast."
  },
  "Pact Magic": {
    category: "Class Feature",
    activation: "Passive",
    flavor: "The magic bestowed by your otherworldly patron operates on alien principles, granting immense but short-lived bursts of power.",
    mechanics: "You have a small number of high-level spell slots that all recharge completely on a Short or Long Rest. All spells are cast at the highest slot level you have.",
    tactics: "Don't hold back in minor skirmishes if a Short Rest is imminent. Coordinate with your party to rest frequently, maximizing your spell output."
  },
  "Charisma Attacks": {
    category: "Subclass Feature",
    activation: "Passive",
    flavor: "Your patron's will guides your blade, bypassing raw physical strength in favor of pure, imposing presence.",
    mechanics: "When attacking with a one-handed melee weapon that lacks the two-handed property, you can use your Charisma modifier instead of Strength or Dexterity for attack and damage rolls.",
    tactics: "Allows you to completely dump Strength and focus entirely on Charisma, scaling both your spellcasting and melee combat simultaneously."
  },
  "Genie's Vessel": {
    category: "Subclass Feature",
    activation: "Action",
    flavor: "A magical trinket gifted by your elemental patron contains a luxurious pocket dimension just for you.",
    mechanics: "You can magically vanish into your vessel for a number of hours equal to twice your proficiency bonus. You can also use it as a spellcasting focus.",
    tactics: "Perfect for safe rests in hostile environments, smuggling the entire party (later on), or hiding in plain sight."
  },
  "Eldritch Invocations": {
    category: "Class Feature",
    activation: "Passive",
    flavor: "Forbidden fragments of occult knowledge physically alter your form or permanently expand your magical repertoire.",
    mechanics: "Select passive buffs or at-will spells from a specific list. Examples include adding your Charisma to Eldritch Blast damage or seeing in magical darkness.",
    tactics: "Agonizing Blast is mathematically essential for damage. Repelling Blast provides incredible, resourceless battlefield control."
  },

  // Fighter
  "Combat Superiority": {
    category: "Subclass Feature",
    activation: "Special",
    flavor: "Years of rigorous tactical training allow you to execute breathtaking martial maneuvers with pinpoint precision.",
    mechanics: "You gain a pool of Superiority Dice (d8s) used to fuel special maneuvers like Disarming Attack, Trip Attack, or Riposte. Dice recharge on a Short or Long Rest.",
    tactics: "Use Trip Attack on your first hit to knock the enemy prone, granting you Advantage on all subsequent melee attacks against them."
  },
  "Action Surge": {
    category: "Class Feature",
    activation: "Special",
    flavor: "Tapping into a deep, hidden reserve of adrenaline, you move in a blur of motion, striking before foes can blink.",
    mechanics: "You can push yourself beyond your normal limits for a moment, taking one additional Action on your turn. Recharges on a Short or Long Rest.",
    tactics: "Use for massive burst damage rounds, or to dash into position and attack in the same turn. Can also be used to cast a second spell if multiclassed."
  },
  "Second Wind": {
    category: "Class Feature",
    activation: "Bonus Action",
    flavor: "You grit your teeth through the pain, finding a sudden surge of stamina to keep fighting.",
    mechanics: "Regain hit points equal to 1d10 + your fighter level. Recharges on a Short or Long Rest.",
    tactics: "Use it early in the fight once you've taken moderate damage. Don't hoard it for emergencies, as you want to maximize its usage between rests."
  },
  "Fighting Style": {
    category: "Class Feature",
    activation: "Passive",
    flavor: "Endless drilling of specific combat stances has made your chosen method of warfare second nature.",
    mechanics: "Adopt a specialty such as Archery (+2 to ranged attacks), Defense (+1 AC), or Dueling (+2 damage with a single weapon).",
    tactics: "Pick a style that defines your core combat loop. Archery mathematically offsets the penalty of the Sharpshooter feat beautifully."
  },
  "Unwavering Mark": {
    category: "Subclass Feature",
    activation: "On Hit",
    flavor: "You exude a menacing aura, promising swift retribution to any foe who dares look away from you.",
    mechanics: "When you hit a creature with a melee attack, they have Disadvantage on attacks against targets other than you. If they attack someone else, you can make a special bonus action attack against them.",
    tactics: "The ultimate tanking tool. Lock down heavy hitters, forcing them to waste attacks on your high AC or suffer immediate, high-damage retaliation."
  },

  // Rogue
  "Sneak Attack": {
    category: "Class Feature",
    activation: "On Hit",
    flavor: "With deadly precision, you exploit a momentary distraction to slip your blade through a gap in the enemy's armor.",
    mechanics: "Once per turn, deal extra damage (scaling with level) to one creature you hit with an attack if you have Advantage, or if an active enemy of the target is within 5 feet.",
    tactics: "Always try to fight near your party's frontline fighters to guarantee the damage, or use Cunning Action (Hide) to gain Advantage."
  },
  "Whispers of the Dead": {
    category: "Subclass Feature",
    activation: "Passive",
    flavor: "The lingering spiritual echoes of the deceased whisper their lifetime of expertise directly into your mind.",
    mechanics: "Whenever you finish a Short or Long Rest, gain one skill or tool proficiency of your choice, replacing the previous one.",
    tactics: "Adapt dynamically to the day's challenges. Need to pick a complex lock? Rest for thieves' tools. Need to navigate courtly intrigue? Rest for Persuasion."
  },
  "Cunning Action": {
    category: "Class Feature",
    activation: "Bonus Action",
    flavor: "Your sheer agility lets you dart across the battlefield, slipping away before enemies can react.",
    mechanics: "You can take a Bonus Action on each of your turns in combat to take the Dash, Disengage, or Hide action.",
    tactics: "The cornerstone of rogue survivability. Hit the enemy with your Action, then Disengage and retreat, or Hide to set up next turn's Sneak Attack."
  },
  "Psychic Blades": {
    category: "Subclass Feature",
    activation: "Action",
    flavor: "You manifest shimmering, semi-transparent daggers of pure thought that bypass physical armor.",
    mechanics: "Manifest psychic blades when you attack. They deal psychic damage and leave no physical marks. You can make a bonus action attack with a second blade.",
    tactics: "Great for dual-wielding without needing to actually hold weapons, keeping your hands free. Bypasses physical damage resistances effectively."
  },
  "Psychic Whispers": {
    category: "Subclass Feature",
    activation: "Action",
    flavor: "You forge a subtle psychic network between your allies, communicating complex tactics in utter silence.",
    mechanics: "Establish telepathic communication with a group of creatures for hours. You can speak telepathically regardless of language barriers.",
    tactics: "Essential for stealth operations, coordinating ambushes, or strategizing while physically separated or restrained."
  },
  "Fancy Footwork": {
    category: "Subclass Feature",
    activation: "Passive",
    flavor: "You weave through melee combat like a dancer, your strikes serving to propel you safely out of reach.",
    mechanics: "If you make a melee attack against a creature, that creature can't make opportunity attacks against you for the rest of your turn.",
    tactics: "Frees up your Bonus Action. Instead of using Cunning Action to Disengage, you can Two-Weapon Fight or Dash away after attacking."
  },
  "Rakish Audacity": {
    category: "Subclass Feature",
    activation: "Passive",
    flavor: "Your overwhelming bravado allows you to single out targets and engage them in deadly one-on-one duels.",
    mechanics: "Add your Charisma modifier to your Initiative rolls. You also gain a new way to use Sneak Attack if you are within 5 feet of your target and no other creatures are adjacent.",
    tactics: "Seek out isolated targets (like snipers or casters). The initiative boost ensures you strike first, often eliminating threats before they act."
  },

  // Wizard
  "Wizardly Quill": {
    category: "Subclass Feature",
    activation: "Passive",
    flavor: "You conjure a magical quill woven from pure arcane force, writing spells with impossible speed.",
    mechanics: "Summon a quill that requires no ink. Using it halves the time and gold it takes to copy spells into your spellbook.",
    tactics: "Dramatically reduces the economic burden of scribing spells. Copy every scroll you find without bankrupting the party."
  },
  "Awakened Spellbook": {
    category: "Subclass Feature",
    activation: "Passive",
    flavor: "Your spellbook thrums with its own nascent consciousness, assisting your spellcasting by altering reality's parameters.",
    mechanics: "Your spellbook acts as an arcane focus. When you cast a spell that deals damage, you can change the damage type to another type of a spell in your book.",
    tactics: "Exploit elemental vulnerabilities. Turn a mundane Fireball into an Acidball or Thunderball to bypass a dragon's fire immunity."
  },
  "Portent": {
    category: "Subclass Feature",
    activation: "Passive",
    flavor: "Glimpses of the immediate future press into your mind, allowing you to forcefully superimpose your visions onto reality.",
    mechanics: "Roll two d20s after a long rest and record them. Replace any attack roll, saving throw, or ability check made by you or a creature you can see with one of these rolls.",
    tactics: "Use low rolls to guarantee an enemy fails a critical saving throw (like Banishment or Hold Person), and high rolls to ensure your allies succeed or crit."
  },
  "Divination Savant": {
    category: "Subclass Feature",
    activation: "Passive",
    flavor: "The underlying mathematics of foresight and fate come to you with effortless clarity.",
    mechanics: "The gold and time you must spend to copy a Divination spell into your spellbook is halved.",
    tactics: "Prioritize acquiring Divination scrolls. Spells like Scrying or Arcane Eye provide massive utility at half the usual scribing cost."
  },

  // Artificer
  "Magical Tinkering": {
    category: "Class Feature",
    activation: "Action",
    flavor: "You imbue mundane objects with a temporary spark of magic, turning pebbles into flashlights or gears into noise-makers.",
    mechanics: "Touch a tiny object to grant it a magical property: emitting light, playing a recorded message, emitting an odor, or displaying text/images.",
    tactics: "Highly versatile. Toss glowing coins down dark shafts, leave recorded warning messages for patrols, or create foul smells to distract beasts."
  },
  "Experimental Elixir": {
    category: "Subclass Feature",
    activation: "Bonus Action",
    flavor: "You hastily mix volatile reagents in combat, producing glowing concoctions with unpredictable, potent effects.",
    mechanics: "Whenever you finish a Long Rest, magically produce an experimental elixir in an empty flask. You can expend a spell slot to create additional elixirs.",
    tactics: "Pre-buff the party before kicking down a door. The flight or +1 AC elixirs are incredibly impactful when distributed strategically."
  },

  // Barbarian
  "Rage": {
    category: "Class Feature",
    activation: "Bonus Action",
    flavor: "You let go of all restraint, surrendering to a primal, bloodthirsty fury that dulls pain and fuels your strikes.",
    mechanics: "Gain advantage on Strength checks/saves, bonus damage on Strength attacks, and resistance to bludgeoning, piercing, and slashing damage. Lasts 1 minute.",
    tactics: "Activate turn one. Always attack aggressively to keep the rage from dropping, utilizing reckless attacks to ensure you hit."
  },
  "Unarmored Defense": {
    category: "Class Feature",
    activation: "Passive",
    flavor: "Your thick skin and preternatural danger sense deflect blows that would shatter steel.",
    mechanics: "While not wearing armor, your Armor Class equals 10 + your Dexterity modifier + your Constitution modifier. You can use a shield and still gain this benefit.",
    tactics: "Focus on Constitution over Dexterity for a massive health pool that also boosts your AC, keeping you alive in the thick of melee."
  },
  "Spirit Seeker": {
    category: "Subclass Feature",
    activation: "Action",
    flavor: "You open your mind to the primal rhythms of the wild, communicating with the spirits of beast and earth.",
    mechanics: "You can cast Beast Sense and Speak with Animals, but only as rituals.",
    tactics: "Use out of combat to gather intelligence. Local fauna often see everything; a rat or raven can map out an entire enemy stronghold."
  },
  "Frenzy": {
    category: "Subclass Feature",
    activation: "Bonus Action",
    flavor: "Your rage descends into a total loss of sanity, pushing your body far past its biological limits.",
    mechanics: "When you rage, you can choose to enter a Frenzy. You can make a single melee weapon attack as a bonus action on each of your turns, but gain a level of Exhaustion afterwards.",
    tactics: "Save this strictly for boss fights or desperate situations. Exhaustion stacks quickly and imposes severe penalties, so use it sparingly."
  },
  "Mindless Rage": {
    category: "Subclass Feature",
    activation: "Passive",
    flavor: "Your fury burns so fiercely that insidious magic finds no purchase in your roaring mind.",
    mechanics: "You can't be charmed or frightened while raging. Entering a rage suspends these effects for the duration.",
    tactics: "Completely nullifies the biggest weaknesses of a martial character. Laugh off a dragon's Frightful Presence or a vampire's Charm."
  },
  "Reckless Attack": {
    category: "Class Feature",
    activation: "Special",
    flavor: "You throw all concern for defense to the wind, stepping directly into an enemy's guard to deliver a crushing blow.",
    mechanics: "When you make your first attack on your turn, you can choose to gain Advantage on all Strength-based melee attacks during that turn. In exchange, attacks against you have Advantage until your next turn.",
    tactics: "Use frequently. Your Rage resistances and high HP easily absorb the extra hits you'll take, while the Advantage ensures your massive hits connect."
  },

  // Druid
  "Balm of the Summer Court": {
    category: "Subclass Feature",
    activation: "Bonus Action",
    flavor: "You channel the warm, revitalizing light of the fey summer court to knit wounds and soothe pain.",
    mechanics: "You have a pool of fey energy represented by d6s. As a bonus action, expend dice to heal an ally within 120 feet and grant them temporary hit points.",
    tactics: "An incredible healing tool that doesn't cost spell slots. Use it to bring up downed allies from massive distances without interrupting your main Action."
  },
  "Wild Shape": {
    category: "Class Feature",
    activation: "Action",
    flavor: "Your form blurs and shifts, bones cracking and reshaping as you assume the physical form of a beast.",
    mechanics: "Magically assume the shape of a beast that you have seen before twice per short rest. You assume the beast's hit points and physical stats.",
    tactics: "In combat, use high-HP beasts (like Bears) to absorb damage. Out of combat, transform into spiders or birds for unparalleled scouting."
  },
  "Spirit Totem": {
    category: "Subclass Feature",
    activation: "Bonus Action",
    flavor: "You summon an ethereal woodland spirit whose presence violently disrupts or gently aids the battlefield.",
    mechanics: "Summon an incorporeal spirit (Bear, Eagle, or Unicorn) to a point within 60 feet. The spirit projects an aura that grants temporary HP, buffs healing, or provides advantage on attacks.",
    tactics: "The Bear totem grants constant temporary hit points every round—position it in the center of your frontline to make your party virtually unkillable."
  },
  "Mighty Summoner": {
    category: "Subclass Feature",
    activation: "Passive",
    flavor: "The creatures you conjure are steeped in raw, primal magic, rendering them exceptionally lethal.",
    mechanics: "Beasts and fey you conjure have 2 extra hit points per Hit Die, and their attacks count as magical for the purpose of overcoming resistances.",
    tactics: "Spells like Conjure Animals become overwhelmingly powerful. Summon a pack of wolves that can rip through physically resistant enemies with ease."
  },

  // Monk
  "Martial Arts": {
    category: "Class Feature",
    activation: "Passive",
    flavor: "Through grueling, ascetic physical conditioning, your bare hands hit with the force of an iron mace.",
    mechanics: "You can use Dexterity for unarmed strikes and monk weapons, roll a scaling martial arts die in place of normal damage, and make an unarmed strike as a bonus action after attacking.",
    tactics: "Provides an incredibly consistent baseline of damage. Always take advantage of your bonus action attack to maximize your damage output."
  },
  "Ki": {
    category: "Class Feature",
    activation: "Special",
    flavor: "You harness the ambient mystical energy of the universe, channeling it through your chakras.",
    mechanics: "Spend Ki points to fuel special features like Flurry of Blows (two bonus unarmed strikes), Patient Defense (Dodge as a bonus action), or Step of the Wind (Dash/Disengage). Recharges on a Short Rest.",
    tactics: "Stunning Strike is the most powerful use of Ki. Burn points rapidly against bosses to stun them, bypassing their turns entirely."
  },
  "Open Hand Technique": {
    category: "Subclass Feature",
    activation: "On Hit",
    flavor: "You strike the delicate pressure points and nerve clusters of your foes, forcing their bodies to rebel against them.",
    mechanics: "When you hit with a Flurry of Blows attack, you can force the target to make a saving throw or be knocked prone, pushed 15 feet, or stripped of their reactions.",
    tactics: "Knocking enemies prone grants you and melee allies advantage. Stripping reactions allows you to easily bypass heavily guarded chokepoints."
  },

  // Shared / Other Features
  "Spellcasting": {
    category: "Class Feature",
    activation: "Action",
    flavor: "You bend the underlying weave of reality to your will, manifesting phenomena of impossible wonder and destruction.",
    mechanics: "You draw on arcane or divine magic to cast spells, utilizing spell slots and specific casting modifiers.",
    tactics: "Control the battlefield. Spells that disable enemies or change the terrain are often more valuable than raw damage."
  },
  "Breath Weapon": {
    category: "Racial Trait",
    activation: "Action",
    flavor: "You inhale deeply, sparking the elemental engine within your chest before unleashing a torrent of destruction.",
    mechanics: "Exhale destructive energy in a cone or line. Targets must make a saving throw, taking damage on a failure or half on a success.",
    tactics: "Use when enemies are grouped up tightly. Wait for martial classes or crowd control to corral targets into the perfect formation."
  },
  "Firbolg Magic": {
    category: "Racial Trait",
    activation: "Action",
    flavor: "The gentle, illusion-laced magic of the deep forest flows naturally through your blood.",
    mechanics: "You can cast Detect Magic and Disguise Self once per short or long rest. When you use this version of Disguise Self, you can seem up to 3 feet shorter or taller.",
    tactics: "Excellent utility that doesn't consume your class spell slots. Useful for scouting human settlements without drawing attention to your size."
  },
  "Shapechanger": {
    category: "Racial Trait",
    activation: "Action",
    flavor: "Your flesh is like clay, morphing flawlessly to mimic any humanoid form you have observed.",
    mechanics: "You can shift your appearance to any humanoid of your size. Your equipment does not transform with you.",
    tactics: "The ultimate infiltration tool. Stash a variety of mundane clothes in your inventory to match your new faces and breeze past checkpoints."
  }
};
