import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

/** Delete every visible task through the API so each test starts clean. */
async function clearAllTasks(request: APIRequestContext) {
  for (let i = 0; i < 20; i++) {
    const { data } = await (await request.get('/api/tasks')).json();
    if (data.length === 0) return;
    for (const task of data) await request.delete(`/api/tasks/${task.id}`);
  }
}

async function addTask(page: Page, title: string, description: string) {
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Description').fill(description);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByRole('heading', { name: title, level: 3 })).toBeVisible();
}

const cards = (page: Page) => page.getByTestId('task-card');

test.beforeEach(async ({ page, request }) => {
  await clearAllTasks(request);
  await page.goto('/');
});

test('shows an empty state, then a newly created task', async ({ page }) => {
  await expect(page.getByText('Nothing waiting on you.')).toBeVisible();

  await addTask(page, 'Buy books', 'Buy books for the next school year');

  await expect(cards(page)).toHaveCount(1);
  await expect(page.getByText('Buy books for the next school year')).toBeVisible();
  await expect(page.getByLabel('Title')).toHaveValue('');
});

test('validates required fields', async ({ page }) => {
  await page.getByRole('button', { name: 'Add', exact: true }).click();

  await expect(page.getByText('Please enter a title.')).toBeVisible();
  await expect(page.getByText('Please enter a description.')).toBeVisible();
  await expect(cards(page)).toHaveCount(0);
});

test('edits a task', async ({ page }) => {
  await addTask(page, 'Clean home', 'Need to clean the bedroom');

  await page.getByRole('button', { name: 'Edit Clean home' }).click();
  await expect(page.getByRole('heading', { name: 'Edit task' })).toBeVisible();
  await page.getByLabel('Title').fill('Clean the whole house');
  await page.getByRole('button', { name: 'Save' }).click();

  await expect(page.getByRole('heading', { name: 'Clean the whole house', level: 3 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Clean home', level: 3 })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Add a task' })).toBeVisible();
});

test('marks a task as done and it disappears (also after reload)', async ({ page }) => {
  await addTask(page, 'Takehome assignment', 'Finish the mid-term assignment');

  await page.getByRole('button', { name: 'Mark Takehome assignment as done' }).click();

  await expect(cards(page)).toHaveCount(0);
  await page.reload();
  await expect(cards(page)).toHaveCount(0);
});

test('deletes a task after confirmation', async ({ page }) => {
  await addTask(page, 'Play Cricket', 'Plan the soft ball match on Sunday');

  await page.getByRole('button', { name: 'Delete Play Cricket' }).click();
  await page.getByRole('button', { name: 'Confirm delete Play Cricket' }).click();

  await expect(cards(page)).toHaveCount(0);
});

test('shows only the 5 most recent open tasks; finishing one reveals the next', async ({ page }) => {
  for (let i = 1; i <= 6; i++) await addTask(page, `Task ${i}`, `Description ${i}`);

  await expect(cards(page)).toHaveCount(5);
  await expect(page.getByRole('heading', { name: 'Task 1', level: 3 })).toHaveCount(0);
  await expect(cards(page).first()).toContainText('Task 6');

  await page.getByRole('button', { name: 'Mark Task 6 as done' }).click();

  await expect(page.getByRole('heading', { name: 'Task 1', level: 3 })).toBeVisible();
  await expect(cards(page)).toHaveCount(5);
});
