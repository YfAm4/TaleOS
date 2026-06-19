import { test, expect } from '@playwright/test';

test('Codex Companion right-click and history works', async ({ page }) => {
  await page.goto('/');

  // 1. Verify global right-click blocker
  let contextMenuPrevented = false;
  await page.evaluate(() => {
    document.addEventListener('contextmenu', (e) => {
      if (e.defaultPrevented) {
        window.contextMenuPrevented = true;
      }
    });
  });

  await page.click('body', { button: 'right' });
  contextMenuPrevented = await page.evaluate(() => window.contextMenuPrevented);
  expect(contextMenuPrevented).toBe(true);

  // 2. Login
  await page.fill('input[placeholder="Username"]', 'testuser');
  await page.fill('input[type="password"]', '1234');
  await page.click('button:has-text("INITIALIZE CONNECTION")');
  
  // 3. Go to Character Creation
  await page.click('button:has-text("Forge a New Soul")');
  
  // 4. Answer Survey Questions (always picking Option 1)
  for (let i = 0; i < 8; i++) {
    await page.waitForSelector('button.w-full.h-full.text-left');
    await page.locator('button.w-full.h-full.text-left').first().click();
  }

  // 5. Results Screen -> Expand Synergy Card (Type 1 -> Paladin)
  const paladinCard = page.locator('h3', { hasText: 'Paladin' }).first();
  await expect(paladinCard).toBeVisible();
  await paladinCard.click();
  
  // 6. Test Codex Window
  const featureTooltip = page.locator('span.cursor-help', { hasText: 'Divine Sense' }).first();
  await expect(featureTooltip).toBeVisible();
  
  // Right-click it
  await featureTooltip.click({ button: 'right' });
  
  // Verify Codex Window opens
  const codexWindow = page.locator('div.fixed.z-\\[100\\]:has-text("Codex Companion")');
  await expect(codexWindow).toBeVisible();
  await expect(codexWindow.locator('h4', { hasText: 'Divine Sense' })).toBeVisible();

  // Test History: Right-click another tooltip
  const raceTooltip = page.locator('span.cursor-help', { hasText: 'Aasimar' }).first();
  await raceTooltip.click({ button: 'right' });
  await expect(codexWindow.locator('h4', { hasText: 'Aasimar' })).toBeVisible();

  // Aasimar has nested traits in the codex window (e.g., Celestial Resistance, Healing Hands, Light Bearer)
  const nestedTooltip = codexWindow.locator('span.cursor-help', { hasText: 'Healing Hands' }).first();
  if (await nestedTooltip.isVisible()) {
      await nestedTooltip.click({ button: 'right' });
      await expect(codexWindow.locator('h4', { hasText: 'Healing Hands' })).toBeVisible();
      
      // Navigate Back
      await page.click('button:has-text("Back")');
      await expect(codexWindow.locator('h4', { hasText: 'Aasimar' })).toBeVisible();
  }
  
  // Navigate Back again to Divine Sense
  await page.click('button:has-text("Back")');
  await expect(codexWindow.locator('h4', { hasText: 'Divine Sense' })).toBeVisible();
});
