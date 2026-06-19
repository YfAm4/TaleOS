import os
import json
from google import genai

# Assuming the user has GOOGLE_API_KEY or GEMINI_API_KEY in their environment
# If not, we will need them to set it. Instantiated lazily to prevent server crash on import.

def generate_prose(math_outcome: dict, tone_profile: str = "Brutal") -> str:
    """
    Takes the deterministic math outcome from the Swarm Causality Matrix
    and generates prose. It is STRICTLY forbidden from altering the math.
    """
    
    prompt = f"""
    You are the prose generator for TaleOS.
    The math engine has calculated the following combat outcome. You may NOT alter the numbers, invent resources, or save the players. 
    You must narrate this exact outcome in a {tone_profile} tone.
    
    OUTCOME DATA:
    {json.dumps(math_outcome, indent=2)}
    
    Narrate what happens:
    """
    
    try:
        client = genai.Client()
        response = client.models.generate_content(
            model='gemini-2.5-pro',
            contents=prompt,
        )
        return response.text
    except Exception as e:
        return f"[SYSTEM LOG] Prose generation failed. Raw outcome: {math_outcome} | Error: {str(e)}"

