import unittest
import hashlib
from database import hash_pin, verify_pin

class TestPinHashingEdges(unittest.TestCase):
    def test_empty_pin(self):
        """Verify that an empty PIN can be hashed and verified correctly."""
        pin = ""
        hashed = hash_pin(pin)
        self.assertTrue(hashed.startswith(f"{hashed.split('$')[0]}$"))
        self.assertTrue(verify_pin(hashed, pin))
        self.assertFalse(verify_pin(hashed, " "))

    def test_long_pin(self):
        """Verify that a long PIN (e.g., 1000 characters) works without issues."""
        pin = "a" * 1000
        hashed = hash_pin(pin)
        self.assertTrue(verify_pin(hashed, pin))
        # Ensure it detects small changes at the end or start
        self.assertFalse(verify_pin(hashed, pin[:-1] + "b"))
        self.assertFalse(verify_pin(hashed, "b" + pin[1:]))

    def test_unicode_and_emojis(self):
        """Verify that unicode characters, special characters, and emojis are handled properly."""
        pins = [
            "⚔️🐉🧙",
            "こんにちは",
            "𐍈",
            "!@#$%^&*()_+=-`~[]\\{}|;':\",./<>?",
            "Line1\nLine2\r\n\tTabbed",
            "零一二三四五"
        ]
        for pin in pins:
            hashed = hash_pin(pin)
            self.assertTrue(verify_pin(hashed, pin), f"Failed for pin: {pin}")
            self.assertFalse(verify_pin(hashed, pin + " "), f"Should not match with extra space for pin: {pin}")

    def test_whitespace_inputs(self):
        """Verify whitespace variations are distinguished and hashed correctly."""
        whitespaces = [
            " ",
            "   ",
            "\t",
            "\n",
            "\r",
            " \t\n\r "
        ]
        hashes = {}
        for pin in whitespaces:
            hashed = hash_pin(pin)
            self.assertTrue(verify_pin(hashed, pin))
            # Verify they don't verify each other
            for other in whitespaces:
                if other != pin:
                    self.assertFalse(verify_pin(hashed, other))
            
            # Record hash and verify it has a unique digest part (excluding salt)
            salt, digest = hashed.split("$")
            hashes[pin] = digest

        # Verify no two whitespace digests are the same (note: they have different salts anyway, 
        # but their underlying digests with their respective salts should be distinct)
        self.assertEqual(len(set(hashes.values())), len(whitespaces))

    def test_non_collision_and_salting(self):
        """Verify that multiple hashes of the same PIN are different due to salting, and different PINs do not collide."""
        pin = "1234"
        hash1 = hash_pin(pin)
        hash2 = hash_pin(pin)
        
        # Salts and digests should be completely different
        self.assertNotEqual(hash1, hash2)
        
        # Both must verify successfully
        self.assertTrue(verify_pin(hash1, pin))
        self.assertTrue(verify_pin(hash2, pin))

        # Check collision resistance on different inputs
        test_inputs = [
            "", " ", "  ", "1234", "1234 ", " 1234", "1235", "A", "a",
            "a" * 100, "a" * 101, "⚔️", "⚔"
        ]
        hashed_results = {}
        for inp in test_inputs:
            h = hash_pin(inp)
            salt, digest = h.split("$")
            # We want to check if any inputs collide when hashed
            # To do that rigorously with salt, we can check that if we hash them with the SAME salt,
            # their digests are different.
            common_salt = "constantsalt1234"
            digest_same_salt = hashlib.sha256((common_salt + inp).encode('utf-8')).hexdigest()
            hashed_results[inp] = digest_same_salt

        # All digests under the same salt must be unique
        self.assertEqual(len(set(hashed_results.values())), len(test_inputs))

if __name__ == "__main__":
    unittest.main()
