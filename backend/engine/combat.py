import math
import random

def calculate_ect(levels, tolerance=0.01, max_iter=100):
    """
    Calculate the Effective Combat Tier (ECT) using a fixed-point iteration algorithm.
    Uses XP thresholds (100 * 1.167^L) for weighting.
    Identifies 'Protected Wards' as anyone > 5 levels below the ECT.
    """
    if not levels:
        return 0.0, []
    
    # Initial ECT calculation with all levels included
    avg_xp = sum(100 * (1.167 ** l) for l in levels) / len(levels)
    ect = math.log(avg_xp / 100) / math.log(1.167)
    
    wards = []
    for _ in range(max_iter):
        new_wards = [l for l in levels if l < ect - 5.0]
        non_wards = [l for l in levels if l >= ect - 5.0]
        
        if not non_wards:
            return round(ect, 2), new_wards
            
        # Recalculate ECT considering only non_wards
        avg_xp = sum(100 * (1.167 ** l) for l in non_wards) / len(non_wards)
        new_ect = math.log(avg_xp / 100) / math.log(1.167)
        
        if abs(new_ect - ect) < tolerance:
            ect = new_ect
            wards = new_wards
            break
            
        ect = new_ect
        wards = new_wards
        
    return round(ect, 2), wards

def swarm_causality_matrix(horde_size, ac, attack_bonus):
    """
    Calculates expected hits for a horde, rolls a Swarm Die (d20) for variance,
    and returns exact hits and crits to apply.
    """
    # Calculate target to hit on d20
    target_to_hit = ac - attack_bonus
    
    # Nat 1 always misses, Nat 20 always hits (standard d20 rules)
    target_to_hit = max(2, min(20, target_to_hit))
    
    # Hit chance probability
    hit_chance = (21 - target_to_hit) / 20.0
    
    expected_hits = horde_size * hit_chance
    expected_crits = horde_size * 0.05
    
    swarm_die = random.randint(1, 20)
    
    if swarm_die == 1:
        hit_multiplier = 0.25
    elif swarm_die == 20:
        hit_multiplier = 1.50
    else:
        # Mid variance
        hit_multiplier = random.uniform(0.88, 1.12)
        
    exact_hits = round(expected_hits * hit_multiplier)
    exact_crits = round(expected_crits * hit_multiplier)
    
    # Ensure exact hits do not exceed horde size (capped logically)
    exact_hits = min(horde_size, exact_hits)
    exact_crits = min(exact_hits, exact_crits) # Can't have more crits than hits
    
    return {
        "expected_hits": expected_hits,
        "swarm_die": swarm_die,
        "hit_multiplier": hit_multiplier,
        "exact_hits": exact_hits,
        "exact_crits": exact_crits
    }
