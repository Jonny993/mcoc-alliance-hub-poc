import type { WarNode } from "./types";

/**
 * Alliance War nodes, tier 1: 50 nodes, numbered 1 to 50.
 *
 * Entered by the maintainer by hand, from their own observation. No external source is cited.
 * A few entries were visibly garbled and were corrected only where the intended word was
 * unambiguous. Two values could not be read and are marked as missing.
 */
export const TIER_1_NODES: readonly WarNode[] = [
  {
    id: 1,
    abilities: [
      {
        title: "Drip Feed - Placebo 3",
        effect:
          "The Attacker gains a 6 second Placebo Buff every 5 seconds. Whenever the Defender is inflicted with a non-Damaging Debuff except for Stun reset this Timer.",
      },
      {
        title: "Resistance Is Futile - 3",
        effect:
          "Whenever the Attacker would receive an effect they are immune to, the Defender gains a non-stacking Power Gain Passive granting 15% Max Power over 3 seconds.",
      },
      {
        title: "Personal Space (Regeneration)",
        effect:
          "For every 2.20 seconds the Attacker is close to the Defender, the Defender gains an indefinite Regeneration Buff, recovering 0.50% of their Max Health per second. Every 2 seconds away from the Defender, removes one of these Buffs.",
      },
      {
        title: "Enhanced Recovery 2",
        effect: "Regeneration effects on the Defender gain 100% increased potency.",
      },
    ],
  },
  {
    id: 2,
    abilities: [
      {
        title: "Special Burst (Neutralize) - 3",
        effect:
          "When the Defender activates a Special Attack, the Attacker is inflicted with a 75% Neutralize Passive for 10 seconds.",
      },
      {
        title: "Combat Déjà vu (Placebo) - 3",
        effect:
          "Whenever the Attacker lands the same type of Basic Attack twice in a row, they gain a Placebo Buff for 5 seconds.",
      },
      {
        title: "Prey on the Feeble - 3",
        effect:
          "Whenever the Attacker's Buffs are nullified, expire, or fail to trigger due to reduced Ability Accuracy, the Defender gains a Passive Prowess increasing Special Attack damage by 100% until their next Special Attack.",
      },
    ],
  },
  {
    id: 3,
    abilities: [
      {
        title: "Sloped Armor - 3",
        effect: "Each Armor Up Buff gives the Defender a 30% Chance to Glance incoming Attacks.",
      },
      {
        title: "Chitinous Thorns",
        effect:
          "Each time the Attacker makes contact with the Defender, the Attacker is inflicted with a Bleed Debuff for each Armor Up Buff on the Defender. Each Bleed deals 50% of the Defender's Attack in Direct Damage over 5 second(s).",
      },
      {
        title: "Enhanced Bleed - 2",
        effect: "Bleed Debuffs on the Attacker gain 80% increased potency.",
      },
    ],
  },
  {
    id: 4,
    abilities: [
      {
        title: "Steady Buildup (Reverse Controls)",
        effect:
          "The Defender has 100% increased Defensive Ability Accuracy. When the Attacker is inflicted with 3 or more Debuffs, they are inflicted with a Reversed Controls Passive until they have 0 Debuffs.",
      },
      {
        title: "Calcify - 3",
        effect:
          "Whenever the Defender activates a Special Attack, they inflict 3 Petrify Debuff at 25% Potency lasting 15 seconds for each Bar of Power spent.",
      },
    ],
  },
  {
    id: 5,
    abilities: [
      {
        title: "Ebb and Flow - Knock Down",
        effect:
          "The Defender has Protection, reducing all incoming damage by 60%. Knocking down the Defender removes the Protection and grants the Attacker a Fury Passive, increasing Attack Rating by 40% for 12 second(s). When the Fury expires, the Protection returns, and all Debuffs on the Defender are Purified.",
      },
      {
        title: "Obstinate Charge - 3",
        effect:
          "While the Defender is Dashing forwards and during their first Light or Medium Attack in a combo, they are Immune to Stun Debuffs. When the Attacker performs a Well-Timed Block, this Immunity goes on cooldown for 6 seconds.",
      },
      {
        title: "Bolster - Energy - 3",
        effect:
          "While suffering from a Damage Over Time effect that deals Energy Damage, the Defender gains +90% Energy Resistance.",
      },
    ],
  },
  {
    id: 6,
    abilities: [
      {
        title: "Arrogance - 3",
        effect:
          "Every 10 hits in the Attacker's Combo Meter inflicts them with a Falter Passive for 3 seconds. When the Attacker is struck, a Falter is removed.",
      },
      {
        title: "Power Thief - Power Efficiency",
        effect:
          "Whenever the Attacker Misses, the Defender gains a 50% Power Efficiency Passive for 10 seconds.",
      },
    ],
  },
  {
    id: 7,
    abilities: [
      {
        title: "Second Wind (Damage Reflection) - 3",
        effect:
          "Whenever the Defender Purifies or Cleanses a Debuff, they gain a Damage Reflection Passive for 8 seconds dealing back 50% of the damage dealt by the Attacker.",
      },
      {
        title: "Special Burst Lock Down (Attacker) - 3",
        effect:
          "When the Attacker activates a Special Attack, the Defender is inflicted with a Heal Block and an Armor Break Debuff reducing Armor Rating by 40%, each lasting 15 seconds.",
      },
    ],
  },
  {
    id: 8,
    abilities: [
      {
        title: "Rage (Glance) - 3",
        effect:
          "The Defender cannot lose more than 2.50% of their Max Health from a single damage source. If an attack reaches this damage cap, the Defender gains an indefinite +50% Fury Buff. Max stacks: 5. While at max stacks, the Defender gains a Glancing Buff. If this Glancing Buff is removed or fails to trigger, it returns after 6 seconds.",
      },
      {
        title: "Rise to Power - 3",
        effect:
          "When the Defender is knocked down a 4 second timer starts. While active, each time the Defender lands a hit or strikes into the block, they gain 50% of a Bar of Power.",
      },
    ],
  },
  {
    id: 9,
    abilities: [
      {
        title: "Hazard Shift - Rupture, Bleed",
        effect:
          "Striking the Defender has a 40% chance to inflict the Attacker with a Rupture Debuff, dealing 30% of the Defender's Attack in Damage over 7 second(s). Every 12 second (S), this is swapped for a chance to inflict Bleed instead.",
      },
      {
        title: "Blood in the Water - 1",
        effect:
          "While the Attacker is suffering from a Debuff, the Defender gains a Passive Fury granting +100% Attack Rating lasting until all Debuffs on the Attacker expire.",
      },
      {
        title: "Power Efficiency",
        effect: "The Defender's Special Attacks cost 50% less Power.",
      },
    ],
  },
  {
    id: 10,
    abilities: [
      {
        title: "Reinvigorated (Fury) - 3",
        effect:
          "Every time a Regeneration Buff or Passive is activated, if the Defender is not Heal Blocked the Defender gains a dormant Vigor Charge. Once the Defender reaches 10 Vigor Charges they're consumed and the Defender gains a Passive Fury granting +100% Attack for 10 seconds.",
      },
      {
        title: "Masochism Over Time - 3",
        effect:
          "Whenever the Defender is inflicted with a Debuff, it is immediately Purified and the Defender gains a Regeneration Buff, granting 15% of their Max Health over 7 seconds. This Ability has a 7 second cooldown.",
      },
      {
        title: "Vigorous Assault",
        effect:
          "While the Defender has a Regen Buff active they gain +65% attack rating and their attacks become Unblockable.",
      },
      {
        title: "Indomitable",
        effect:
          "The Defender's healing abilities can't be reversed, when this would occur they're instead only prevented from Healing.",
      },
    ],
  },
  {
    id: 11,
    abilities: [
      {
        title: "Strike Counter (Amplify)",
        effect:
          "The Attacker starts with 5 Light Charges, 4 Medium Charges, and 2 Heavy Charges. A Charge is removed whenever the Attacker lands a corresponding Attack, and all Charges are reset when the Attacker lands a Special Attack. When any Charge reaches 0, the Defender gains an indefinite 10% Amplify Passive every 2 seconds, -0.5 for each additional Charge at 0.",
      },
      {
        title: "Encroaching Root - 3",
        effect:
          "Every 12 seconds the Attacker is Passively Rooted for 4 seconds unless they are performing a Special Attack when the timer expires.",
      },
    ],
  },
  {
    id: 12,
    abilities: [
      {
        title: "Strike Counter - Combat Power Rate",
        effect:
          "The Attacker starts with 5 Light Charge(s), 4 Medium Charge(s), and 2 Heavy Charge(s). A Charge is removed whenever the Attacker lands a corresponding Attack, and all Charges are reset when the Attacker lands a Special Attack. When any Charge reaches [missing], the Attacker's Combat Power Rate decreases over time until Charges are reset.",
      },
      {
        title: "Sixth Sense - 3",
        effect: "The Defender has a 50% chance to Auto-Block all Medium and Light Attacks.",
      },
    ],
  },
  {
    id: 13,
    abilities: [
      {
        title: "Steady Now (Severe Unsteady) - 3",
        effect:
          "At the start of the fight an 18 second Combo Timer starts. If the Attacker does not gain 15 Combo before it expires, they are inflicted with a Severe Unsteady Debuff for 15 seconds. When this Debuff ends for any reason, the Combo Timer restarts.",
      },
      {
        title: "Intercept (Suppression) - 3",
        effect:
          "If the Defender hasn't been Intercepted in 10 seconds, every 3 seconds the Attacker is inflicted with a 10% Suppression Debuff, each lasting 6 seconds.",
      },
    ],
  },
  {
    id: 14,
    abilities: [
      {
        title: "Ebb and Flow - Knock Down",
        effect:
          "The Defender has Protection, reducing all incoming damage by 60%. Knocking down the Defender removes the Protection and grants the Attacker a Fury Passive, increasing Attack Rating by 40% for 12 second(s). When the Fury expires, the Protection returns, and all Debuffs on the Defender are Purified.",
      },
      {
        title: "Aggression (Precision)",
        effect:
          "Every 2 seconds, the Defender gains an indefinite +25% Precision Passive. When they are struck, reset the timer and remove a stack.",
      },
      {
        title: "Heavy-Hitter",
        effect:
          "The Defender is Unstoppable during Heavy Attacks. This cannot be prevented by Ability Accuracy Reduction.",
      },
    ],
  },
  {
    id: 15,
    abilities: [
      {
        title: "Phantom Pain (Bleed) - 3",
        effect:
          "When the Attacker lands a hit, the Defender has a 50% chance to be inflicted with a Bleed Debuff dealing no damage over 7.50 seconds.",
      },
      {
        title: "Spinning Wheels (Exhaustion) - 3",
        effect:
          "Whenever the Defender is inflicted with a Debuff, the Attacker is inflicted with an Exhaustion Debuff, reducing Critical Damage Rating by 5% for 15 seconds.",
      },
      {
        title: "Dirty Work - 3",
        effect:
          "When the Attacker Purifies or Cleanses a Debuff, the Defender gains a non-stacking 50% Protection Passive for 10 seconds.",
      },
    ],
  },
  {
    id: 16,
    abilities: [
      {
        title: "Special Burst Tranquilize - 3",
        effect:
          "Whenever the Defender activates a Special Attack, the Attacker is inflicted with a 100% Tranquilize Debuff for 10 seconds.",
      },
      {
        title: "Gifted (Physical Resistance) - 4",
        effect: "Increase the Defender's Physical Resistance by +60%.",
      },
      {
        title: "Blood in the Water - 2",
        effect:
          "While the Attacker is suffering from a Debuff, the Defender gains a Passive Fury granting +150% Attack Rating lasting until all Debuffs on the Attacker expire.",
      },
    ],
  },
  {
    id: 17,
    abilities: [
      {
        title: "Energetic Exercise - 3",
        effect:
          "Each time the Defender gains a buff, they gain an Energize Buff lasting for 12 seconds, increasing the Defender Combat Power Rate by 10%. Max Stacks: 10",
      },
      {
        title: "Immunity (Stun)",
        effect: "The Defender is Immune to Stun effects.",
      },
      {
        title: "Gifted (Ability Accuracy) - 3",
        effect: "The Defender's Ability Accuracy is increased by 100%.",
      },
      {
        title: "But A Minor Setback - 3",
        effect:
          "The Defender is Armor Break and Nullify Immune. Knocking Down the Defender disables this Immunity for 15 seconds.",
      },
    ],
  },
  {
    id: 18,
    abilities: [
      {
        title: "Hazard Shift - Shock, Poison",
        effect:
          "Striking the Defender has a 40% chance to inflict the Attacker with a Shock Debuff, dealing 30% of the Defender's Attack in Damage over 7 second(s). Every 12 second(s), this is swapped for a chance to inflict Poison instead.",
      },
      {
        title: "Feat of Indestructible 1",
        effect:
          "When the Attacker reaches 1 Bar of Power, the Defender gains an Indestructible Buff causing them to ignore all damage for 5 seconds.",
      },
      {
        title: "Power Focus 1",
        effect:
          "The Defender gains +60% Combat Power Rate while below 1 Bar of Power, but suffers -80% Combat Power Rate while above.",
      },
    ],
  },
  {
    id: 19,
    abilities: [
      {
        title: "Reinvigorated (Unblockable) - 3",
        effect:
          "Every time a Regeneration Buff or Passive is activated, if the Defender is not under a Heal Block effect they gain a dormant Vigor Charge. Once the Defender reaches 10 Vigor Charges they're consumed and the Defender gains a Passive Unblockable for 10 seconds.",
      },
      {
        title: "High Energy Diet - 3",
        effect:
          "The Defender has 99% Energy Resistance, and any Hit that deals Energy Damage Regenerates them for what the damage would have been. While the Defender is affected by an Incinerate, Shock, or Coldsnap Debuff, the Defender gains 100% of a Bar of Power every 10 second(s).",
      },
      {
        title: "Indomitable",
        effect:
          "The Defender's healing abilities can't be reversed, when this would occur they're instead only prevented from Healing.",
      },
    ],
  },
  {
    id: 20,
    abilities: [
      {
        title: "Strike Counter (Vitality)",
        effect:
          "The Attacker starts with 5 Light Charges, 4 Medium Charges, and 2 Heavy Charges. A Charge is removed whenever the Attacker lands a corresponding Attack, and all Charges are reset when the Attacker lands a Special Attack. When any Charge reaches 2, the Defender gains an indefinite 10% Vitality Passive every 2 seconds, -0.5 for each additional Charge at 0.",
      },
      {
        title: "Never Back Down - 3",
        effect:
          "When the Attacker dashes back, they gain a Regeneration Timer for 1.20 second(s). Dashing back again while the Regeneration Timer is active grants the Defender a Regeneration Passive restoring 10% of their Max Health over 5 seconds. Max 1 stack.",
      },
      {
        title: "Use It Or Lose It - 3",
        effect:
          "When the Attacker fills a bar of Power, they have 6 second(s) to use a Special Attack, or 20% of their Max Power is instantly Drained.",
      },
    ],
  },
  {
    id: 21,
    abilities: [
      {
        title: "Encroaching Stun - 3",
        effect:
          "Every 20 seconds the Attacker is inflicted with a Stun Debuff for [missing] seconds, unless they are performing a Special Attack when the timer expires. While this Stun is active, the Attacker's Armor Rating is doubled.",
      },
      {
        title: "Reluctant Retaliation - 3",
        effect:
          "When the Attacker activates a Special Attack, they are inflicted with a 40% Cowardice Passive for 15 seconds. Max stacks: 2.",
      },
      {
        title: "Overwhelming Odds - 3",
        effect: "This Defender gains +50% Attack for each Buff on them.",
      },
    ],
  },
  {
    id: 22,
    abilities: [
      {
        title: "Steady Buildup - Fury",
        effect:
          "The Defender has 100% increased Defensive Ability Accuracy. When the Attacker has 3 or more Debuffs, the Defender gains a Fury Passive Increasing Attack Rating by 150% until the Attacker has 0 Debuffs. Whenever the Attacker Purifies a Debuff, they gain a Fury Passive, increasing Attack Rating by 100% for 10 second(s).",
      },
      {
        title: "Special Burst Trauma (Severe) - 3",
        effect:
          "When the Defender activates a Special Attack, the Attacker is inflicted with a Severe Taunt Debuff and a Severe Physical Vulnerability Debuff reducing Physical Resistance by 300, each lasting 15 seconds.",
      },
      {
        title: "Daunting Taunting - 2",
        effect:
          "Each time the Attacker reaches a Bar of Power they are inflicted with a Taunt Debuff for 6 second(s).",
      },
    ],
  },
  {
    id: 23,
    abilities: [
      {
        title: "Ebb and Flow - Intercept",
        effect:
          "The Defender has Protection, reducing all incoming damage by 60%. Intercepting the Defender removes the Protection and grants the Attacker a Fury Passive, increasing Attack Rating by 40% for 12 second(s). When the Fury expires, the Protection returns, and all Debuffs on the Defender are Purified.",
      },
      {
        title: "Now You See Me - 8",
        effect:
          "Every 6 seconds the Attacker is inflicted with a Falter Debuff giving them a 100% chance to Miss for 3 seconds. If the Attacker lands a hit this timer is reset.",
      },
    ],
  },
  {
    id: 24,
    abilities: [
      {
        title: "Daunting Doom - 3",
        effect:
          "Any time any Champion gains a Bar of Power, the Attacker is inflicted with a 10% Daunted Passive for 12 seconds.",
      },
      {
        title: "Fisticuffs - 3",
        effect:
          "Neither Champion can activate Buffs or Debuffs for the first 30 seconds of the fight.",
      },
      {
        title: "SSStylish. - S",
        effect: "Landing a Critical Hit adds 3 to the Attacker's Combo Meter.",
      },
      {
        title: "Critical Setup",
        effect:
          "When the Attacker performs the same Combo-Ending Attack twice in a row, the attack is a Guaranteed Critical Hit.",
      },
    ],
  },
  {
    id: 25,
    abilities: [
      {
        title: "Thorns (Physical) - 3",
        effect:
          "When struck by a contact attack, the Defender has an 80% chance to deal 15% of their Attack as a burst of Physical Damage to the Attacker.",
      },
      {
        title: "Be Like Water - 3",
        effect:
          "Whenever the Defender is inflicted with a non-damaging Debuff, they gain an Unblockable Passive for 10 second(s).",
      },
    ],
  },
  {
    id: 26,
    abilities: [
      {
        title: "Combat Déjà vu (Intensify)",
        effect:
          "Whenever the Attacker lands the same type of Basic Attack twice in a row, the Defender gains a 25% Intensify Buff for 8 seconds.",
      },
      {
        title: "Supercharge - 3",
        effect:
          "Every 15 second(s) the Defender activates a Power Gain Buff, granting 25% of their maximum Power over 10 second(s).",
      },
      {
        title: "Force of Will",
        effect: "The Defender is Immune to Ability Accuracy reduction Passives and Debuffs.",
      },
    ],
  },
  {
    id: 27,
    abilities: [
      {
        title: "Hazard Shift - Poison, Coldsnap",
        effect:
          "Striking the Defender has a 40% chance to inflict the Attacker with a Poison Debuff, dealing 30% of the Defender's Attack in Damage over 7 second(s). Every 12 second(s) this is swapped for a chance to inflict Coldsnap instead.",
      },
      {
        title: "Power Focus 2",
        effect:
          "The Defender gains +60% Combat Power Rate while below 2 Bars of Power, but suffers -80% Combat Power Rate while above.",
      },
      {
        title: "Superior Specials - 1",
        effect:
          "The Defender starts the fight with an indefinite Passive Prowess increasing Special Attack Damage by 50%.",
      },
    ],
  },
  {
    id: 28,
    abilities: [
      {
        title: "Reinvigorated (Unblockable) - 3",
        effect:
          "Every time a Regeneration Buff or Passive is activated, if the Defender is not under a Heal Block effect they gain a dormant Vigor Charge. Once the Defender reaches 10 Vigor Charges they're consumed and the Defender gains a Passive Unblockable for 10 seconds.",
      },
      {
        title: "Buffet Over Time - 3",
        effect:
          "When the Attacker triggers a Buff, it is immediately Nullified and the Defender gains a Regeneration Buff, granting 15% of their Max Health over 7 seconds. This Ability has a 7 second cooldown.",
      },
      {
        title: "Arc Overload - 3",
        effect:
          "At the start of the fight and then every 10 seconds, the Defender gains a 25% Ammo Up Buff and a Regeneration Buff, healing 25% of their Max Health. These Buffs last for 6 seconds.",
      },
      {
        title: "Indomitable",
        effect:
          "The Defender's healing abilities can't be reversed, when this would occur they're instead only prevented from Healing.",
      },
    ],
  },
  {
    id: 29,
    abilities: [
      {
        title: "Setting Boundaries (Placebo)",
        effect:
          "For every 2.20 seconds the Attacker is close to the Defender the Attacker gains a Placebo Buff for 5 seconds.",
      },
      {
        title: "Prey on the Weak - 5",
        effect:
          "The Defender gains 8% of their Max Power each time a Buff is Nullified or expires off the Attacker. Armor Break Debuffs Nullify Armor Up Buffs.",
      },
      {
        title: "Immunity (Stun)",
        effect: "The Defender is Immune to Stun effects.",
      },
      {
        title: "E.M.P. Modification",
        effect:
          "Whenever the attacker gains a Buff, the Defender gains an Overclock charge. Max 10 stacks. For each charge, the Defender deals + 15% Energy Damage with each strike. Defender's Special Attacks convert all charges into Passive Shocks, each dealing 25% of Attack as Energy Damage over 10 seconds.",
      },
    ],
  },
  {
    id: 30,
    abilities: [
      {
        title: "Combat Déjà vu (Disintegration)",
        effect:
          "Whenever the Attacker lands the same type of Basic Attack twice in a row, they are inflicted with a 30% Disintegration Debuff, dealing 60% of the Defender's Base Attack as Direct Damage over 10 seconds.",
      },
      {
        title: "Cold Turkey - 3",
        effect:
          "Whenever a Debuff is Purified or Cleansed off of the Attacker they take a burst of Degeneration damage equal to 40% of the Defender's Attack.",
      },
      {
        title: "Safeguard",
        effect:
          "Prevents the Defender from losing more than 1% Health from any source while being Struck or Blocking Hits.",
      },
    ],
  },
  {
    id: 31,
    abilities: [
      {
        title: "Steady Buildup - Unblockable",
        effect:
          "The Defender has 100% increased Defensive Ability Accuracy. When the Attacker has 3 or more Debuffs, the Defender becomes Unblockable until the Attacker has 0 Debuffs. Whenever the Attacker Purifies a Debuff, they become Unblockable for 7 second(s).",
      },
      {
        title: "Painful Retreat - 3",
        effect:
          "Every 10 seconds, the Attacker is inflicted with a non-stacking Power Sting Debuff for 10 seconds that deals 100% of the Defender's Attack Rating as damage. Remove this Power Stings for every 10 hits on the Attacker's Combo Meter.",
      },
      {
        title: "Heal Block - Debuff",
        effect: "The Attacker is permanently affected by a Heal Block Debuff.",
      },
    ],
  },
  {
    id: 32,
    abilities: [
      {
        title: "Ebb and Flow - Intercept",
        effect:
          "The Defender has Protection, reducing all incoming damage by 60%. Intercepting the Defender removes the Protection and grants the Attacker a Fury Passive, increasing Attack Rating by 40% for 12 second(s). When the Fury expires, the Protection returns, and all Debuffs on the Defender are Purified.",
      },
      {
        title: "Mighty Charge - 1",
        effect:
          "When the Defender Dashes forward they Purify all Debuffs and become Debuff Immune until the end of the Dash Attack.",
      },
    ],
  },
  {
    id: 33,
    abilities: [
      {
        title: "Combat Déjà vu (Prowess Buff)",
        effect:
          "Whenever the Attacker lands the same type of Basic Attack twice in a row, the Defender gains a +50% Prowess Buff for 10 seconds.",
      },
      {
        title: "Prowess Puncture - 3",
        effect:
          "Each time the Defender gains Prowess they also gain a non-stacking Passive Impact charge, granting 60% Block Penetration for 5 seconds.",
      },
      {
        title: "Conflictor - 3",
        effect:
          "When the Defender is inflicted with a Debuff, it is immediately Purified. Cooldown: 7 seconds. When a Debuff is Purified in this way, the Defender gains 75% of a Bar of Power. This cannot bring the Defender to 3 Bars of Power within the first 0.5 seconds of the fight.",
      },
    ],
  },
  {
    id: 34,
    abilities: [
      {
        title: "Second Wind (Unblockable) - 3",
        effect:
          "Whenever the Defender Purifies or Cleanses a Debuff, they gain an Unblockable Charge. If the Defender reaches 3 Unblockable Charges, they gain an Unblockable Passive for 8 seconds.",
      },
      {
        title: "Power Creep - 3",
        effect:
          "Each time the Defender Purifies or Cleanses a Debuff, they gain a Charge that permanently increases their Combat Power Rate by 7%. This goes up to a maximum of 20 Charges.",
      },
      {
        title: "Standing in Fear (Fatigue)",
        effect:
          "For every 2.20 seconds the Attacker is close to the Defender, the Defender gains an indefinite 10% Fatigue Debuff. Every 2 seconds away from the Defender removes one of these Debuffs.",
      },
    ],
  },
  {
    id: 35,
    abilities: [
      {
        title: "Inevitable Power (Power Efficiency) - 3",
        effect:
          "Whenever the Defender gains a Buff, they also gain a Power Charge. Upon reaching 6 Charges, they gain a 50% Power Efficiency Passive, and Immunity to Nullify and Stagger effects for 12 seconds.",
      },
      {
        title: "Make A Stand - 3",
        effect:
          "The Defender has indefinite Protection, reducing all damage received by 90%. This goes onto cooldown for 15 seconds when knocked down.",
      },
      {
        title: "One Eye Open",
        effect:
          "100% of the Damage dealt to the Defender while they are stunned is dealt back to the Attacker.",
      },
      {
        title: "Overwhelming Odds - 2",
        effect: "This Defender gains +25% Attack for each Buff on them.",
      },
    ],
  },
  {
    id: 36,
    abilities: [
      {
        title: "Hazard Shift - Incinerate, Bleed",
        effect:
          "Striking the Defender has a 40% chance to inflict the Attacker with an Incinerate Debuff, dealing 30% of the Defender's Attack in Damage over 7 second(s). Every 12 second(s) this is swapped for a chance to inflict Bleed instead.",
      },
      {
        title: "One Eye Open",
        effect:
          "100% of the Damage dealt to the Defender while they are stunned is dealt back to the Attacker.",
      },
    ],
  },
  {
    id: 37,
    abilities: [
      {
        title: "Root or Rooted",
        effect:
          "Every 12 seconds, the Attacker gets Passively Rooted for 5 seconds. If the Attacker is far away from the Defender when this triggers, the Defender gets Passively Rooted instead. The timer will only restart after the Root has expired and it is paused during Specials.",
      },
      {
        title: "Personal Space (Regeneration)",
        effect:
          "For every 2.20 seconds the Attacker is close to the Defender, the Defender gains an indefinite Regeneration Buff, recovering 0.50% of their Max Health per second. Every 2 seconds away from the Defender removes one of these Buffs.",
      },
      {
        title: "Purified Slate - 3",
        effect:
          "Whenever the Defender activates a Special Attack, they Purify 5 Debuff(s) off them.",
      },
    ],
  },
  {
    id: 38,
    abilities: [
      {
        title: "Ebb and Flow - Knock Down",
        effect:
          "The Defender has Protection, reducing all incoming damage by 60%. Knocking down the Defender removes the Protection and grants the Attacker a Fury Passive, increasing Attack Rating by 40% for 12 second(s). When the Fury expires, the Protection returns, and all Debuffs on the Defender are Purified.",
      },
      {
        title: "Right Back At It - 3",
        effect:
          "When the Defender is knocked down by a Heavy or Special Attack they become Debuff Immune for 8 seconds.",
      },
      {
        title: "Aggression (Prowess)",
        effect:
          "Every 2 seconds, the Defender gains an indefinite +50% Prowess Passive. When they are struck, reset the timer and remove a stack.",
      },
    ],
  },
  {
    id: 39,
    abilities: [
      {
        title: "Rich get Richer (Power) - 3",
        effect: "Whichever Champion has more Unique Buffs gains 12% of a Bar of Power per second.",
      },
      {
        title: "Steady Perseverance - 3",
        effect:
          "When the Defender activates a Special Attack, they gain a Stun Immunity Buff for 8 second(s) plus 2 second(s) for each of the Defender's unique Buffs. This Buff is paused during the Defender's Special Attacks.",
      },
      {
        title: "Footloose - 3",
        effect:
          "After activating a Special Attack, the Defender gains an Evade Buff granting a 25% chance to Evade incoming attacks, and an Unstoppable Buff for 7 seconds.",
      },
    ],
  },
  {
    id: 40,
    abilities: [
      {
        title: "Obstinate Charge - 3",
        effect:
          "While the Defender is Dashing forwards and during their first Light or Medium Attack in a combo, they are Immune to Stun Debuffs. When the Attacker performs a Well-Timed Block, this Immunity goes on cooldown for 6 seconds.",
      },
      {
        title: "Mix Master",
        effect:
          "If the Attacker attempts the same Basic Attack twice in a row the Defender has a 100% chance to Evade the second Attack.",
      },
      {
        title: "Ticking Soul Bomb - 3",
        effect:
          "When the Attacker performs a Well-Timed Block they gain a Fuse Charge. For every 15 hits on the Attacker's Combo Meter, remove 1 Fuse Charge. When the Attacker reaches 3 Fuse Charges they're all consumed and the Attacker is inflicted with a Soul Barb Passive, dealing 12% of the Defender's Attack as Energy Damage per second for each Buff on the Opponent for 20 seconds.",
      },
    ],
  },
  {
    id: 41,
    abilities: [
      {
        title: "Scared Stiff - 3",
        effect:
          "Every 6 seconds the Attacker is inflicted with a Root Debuff for 4 seconds. This Timer is paused while the Attacker is Rooted and is reset if the Attacker lands a hit.",
      },
      {
        title: "Power Focus 2",
        effect:
          "The Defender gains +60% Combat Power Rate while below 2 Bars of Power, but suffers -80% Combat Power Rate while above.",
      },
      {
        title: "Bubble Shield - 3",
        effect:
          "Each time the Attacker Blocks an attack, they are inflicted with an indefinite Bubble Shield Passive, reducing their Block Proficiency by 6%. Every 10 stacks makes the Defender's next attack Passively Unblockable.",
      },
    ],
  },
  {
    id: 42,
    abilities: [
      {
        title: "Steady Buildup - Unblockable",
        effect:
          "The Defender has 100% increased Defensive Ability Accuracy. When the Attacker has 3 or more Debuffs, the Defender becomes Unblockable until the Attacker has 0 Debuffs. Whenever the Attacker Purifies a Debuff, they become Unblockable for 7 second(s).",
      },
      {
        title: "Power Snack - 3",
        effect:
          "When the Attacker triggers a Buff, it is immediately Nullified and the Defender gains 75% of a bar of power. This ability has a 7 second cooldown.",
      },
      {
        title: "One Too Many Hits - 3",
        effect:
          "When the Defender gains a Bar of Power, the Attacker is inflicted with a Power Sting Debuff for 8 seconds. Power Sting triggers and is removed if the Attacker activates a Special Attack, dealing direct damage equal to 50% of the Defender's Attack.",
      },
    ],
  },
  {
    id: 43,
    abilities: [
      {
        title: "Hazard Shift - Incinerate, Shock",
        effect:
          "Striking the Defender has a 40% chance to inflict the Attacker with an Incinerate Debuff, dealing 30% of the Defender's Attack in Damage over 7 second(s). Every 12 second(s), this is swapped for a chance to inflict Shock instead.",
      },
      {
        title: "Empathic Lock - 1",
        effect:
          "All Power Lock, Heal Block and Fate Seal Debuffs are automatically shared with the Attacker for 4 seconds. Attacker begins the fight with these Debuffs for 8 seconds.",
      },
      {
        title: "Aggression (Prowess)",
        effect:
          "Every 2 seconds, the Defender gains an indefinite +50% Prowess Passive. When they are struck, reset the timer and remove a stack.",
      },
    ],
  },
  {
    id: 44,
    abilities: [
      {
        title: "Hazard Shift - Poison, Rupture",
        effect:
          "Striking the Defender has a 40% chance to inflict the Attacker with a Poison Debuff, dealing 30% of the Defender's Attack in Damage over 7 second(s). Every 12 second(s), this is swapped for a chance to inflict Rupture instead.",
      },
      {
        title: "Immunity (Stun)",
        effect: "The Defender is Immune to Stun effects.",
      },
    ],
  },
  {
    id: 45,
    abilities: [
      {
        title: "Hazard Shift - Coldsnap, Bleed",
        effect:
          "Striking the Defender has a 40% chance to inflict the Attacker with a Coldsnap Debuff, dealing 30% of the Defender's Attack in Damage over 7 second(s). Every 12 second(s), this is swapped for a chance to inflict Bleed instead.",
      },
      {
        title: "Conflictor - 3",
        effect:
          "When the Defender is inflicted with a Debuff, it is immediately Purified. Cooldown: [missing] seconds. When a Debuff is Purified in this way, the Defender gains 75% of a Bar of Power. This cannot bring the Defender to 3 Bars of Power within the first 0.5 seconds of the fight.",
      },
      {
        title: "Immunity (Armor Break)",
        effect: "The Defender is Immune to Armor Break Debuffs.",
      },
    ],
  },
  {
    id: 46,
    abilities: [
      {
        title: "Aspect of Evolution",
        effect:
          "Whenever this Defender fills a bar of Power, they raise their Attack, Armor, Critical Rating, Critical Resistance, Block Penetration, Combat Power Rate, and Ability Accuracy attributes by 5% for the remainder of the fight.",
      },
      {
        title: "Enhanced Special 2",
        effect:
          "Special 2 deals 20% more damage and the first melee hit or instant projectile hit, such as that from a beam or psychic blast, is Unblockable. Projectiles with flight time, such as an arrow or rock, are not Unblockable.",
      },
      {
        title: "Steady As She Goes - 3",
        effect:
          "Each time the Attacker Blocks an attack, the Defender gains a 75% Inexorable Passive for 4 seconds.",
      },
      {
        title: "Enhanced Power Gain - 2",
        effect: "Power Gain effects on the Defender gain 100% increased potency.",
      },
    ],
  },
  {
    id: 47,
    abilities: [
      {
        title: "Missing in Action - 3",
        effect:
          "When a Buff on the Defender expires, a 3 seconds timer starts. If the Attacker strikes the Defender with a Heavy or Special Attack before the timer expires, the Defender is inflicted with a Falter Debuff for 5 seconds and the timer is removed. If the timer expires, the Attacker is Faltered instead.",
      },
      {
        title: "Return Policy - 1",
        effect:
          "Whenever any of the Defender's Buffs are Nullified they gain 20% of a Bar of Power. Armor Break Debuffs Nullify Armor Up Buffs.",
      },
      {
        title: "False Confidence - 3",
        effect:
          "Every 5 seconds, the Defender gains a 10 second Fury Buff increasing Attack Rating by 20%. These Buffs start paused, but begin to expire when the Defender is Intercepted.",
      },
      {
        title: "Fight or Flight",
        effect:
          "Every 12 seconds, the Defender gains an Unstoppable Buff for 4 seconds. If the Attacker is far away from the Defender when this triggers, the Attacker gains Unstoppable instead.",
      },
    ],
  },
  {
    id: 48,
    abilities: [
      {
        title: "Safeguard",
        effect:
          "Prevents the Defender from losing more than 1% Health from any source while being Struck or Blocking Hits.",
      },
      {
        title: "Stunning Reflection (Bleed, Shock)",
        effect:
          "At the start of the fight, the Defender gains an indefinite Stun Shield. While this shield is active the Defender can't be Stunned. Every time a Stun is attempted, the Attacker is inflicted with a Stun Debuff for 3 seconds. Inflicting the Defender with either Bleed or Shock puts the Shield on cooldown for 8 seconds. While this cooldown is active, the Attacker gains a +40% Fury Passive.",
      },
      {
        title: "Bane - 1",
        effect:
          "Whichever Champion lands the first hit will place a Curse on the opposing Champion which deals 0.50% of their current Health as Direct Damage per second. Whenever a Champion with the Curse strikes the other Champion or if the Curse has been on the same Champion for 10 seconds, it passes to the other Champion.",
      },
    ],
  },
  {
    id: 49,
    abilities: [
      {
        title: "Stunning Reflection (Poison, Incinerate)",
        effect:
          "At the start of the fight, the Defender receives a permanent Stun shield, while this shield is active the Defender can't be stunned. Every time a Stun is attempted, the Attacker is stunned instead for 3 seconds. The shield will go into a cooldown for 8 seconds if the Defender is inflicted with either Poison or Incinerate. While this cooldown is active, the Attacker gains +40% Attack Rating.",
      },
      {
        title: "Polka Dot Power",
        effect:
          "The Attacker gains no Power from landing or receiving attacks, instead they generate a fixed 8.30% of a Power Bar per second, Ignoring Power Rate, while the Defender is suffering from a damaging effect.",
      },
      {
        title: "Brute Force",
        effect:
          "If the Attacker hasn't landed a hit in 6 seconds they take Direct Damage, losing 100% of their total Health over 30 seconds. Landing a hit removes the Damage and resets the timer. The strength of this Damage is affected by Class Relationships.",
      },
    ],
  },
  {
    id: 50,
    abilities: [
      {
        title: "Healthy Disposition",
        effect: "The Defender rotates between Stun, Slow and Heal Block Immunity every 8 seconds.",
      },
      {
        title: "Combat Déjà vu (Intensify)",
        effect:
          "Whenever the Attacker lands the same type of Basic Attack twice in a row, the Defender gains a 25% Intensify Buff for 8 seconds.",
      },
      {
        title: "Adaptive (Passive)",
        effect:
          "When the Defender is struck, they gain either an indefinite +4% Physical Resistance or Energy Resistance Passive. The type of Passive gained cycles every 8 seconds, starting with Physical Resistance, and only one can be gained per cycle.",
      },
    ],
  },
];
