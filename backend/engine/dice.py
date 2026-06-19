import re
import random

def roll(dice_string: str) -> dict:
    match = re.match(r"^(\d+)?d(\d+)(?:\s*([+-])\s*(\d+))?$", dice_string.strip())
    if not match:
        raise ValueError(f"Invalid dice format: {dice_string}")
        
    num_dice = int(match.group(1)) if match.group(1) else 1
    sides = int(match.group(2))
    sign = match.group(3)
    mod = int(match.group(4)) if match.group(4) else 0

    if num_dice <= 0 or num_dice > 100 or sides <= 0 or sides > 1000:
        raise ValueError("Dice roll limit exceeded. Max 100 dice and 1000 sides.")

    rolls = [random.randint(1, sides) for _ in range(num_dice)]
    sum_rolls = sum(rolls)
    total = sum_rolls

    if sign == "+":
        total += mod
    elif sign == "-":
        total -= mod

    return {
        "dice": f"{num_dice}d{sides}{sign if sign else ''}{mod if sign else ''}",
        "rolls": rolls,
        "modifier": f"{sign}{mod}" if sign else "+0",
        "total": total
    }

def validate_client_roll(roll_data: dict) -> bool:
    """
    Basic sanity check on a client roll.
    Expected dict: { "check": "Attack Roll", "result": 17, "modifier": 5, "total": 22 }
    """
    try:
        result = int(roll_data.get("result", 0))
        modifier = int(roll_data.get("modifier", 0))
        total = int(roll_data.get("total", 0))
        return result + modifier == total
    except (ValueError, TypeError):
        return False
