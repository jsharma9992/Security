const { Builder, By, until } = require('selenium-webdriver');
require('chromedriver');

describe('73Sec_complete_testing', function () {
  this.timeout(30000);
  let driver;

  before(async () => {
    driver = await new Builder().forBrowser('chrome').build();
  });

  after(async () => {
    await driver.quit();
  });

  it('should load homepage and find header text', async () => {
    await driver.get('http://localhost:3000');

    const header = await driver.wait(until.elementLocated(By.css('h1')), 10000);
    const text = await header.getText();

    if (!text.includes('Welcome')) {
      throw new Error(`Unexpected header text: ${text}`);
    }
  });


it('Login and scan', async function() {
  this.timeout(60000); // Extend timeout in case elements load slowly

  await driver.get('http://localhost:3000');
  await driver.sleep(1000);

  // Click "Sign In"
  await driver.findElement(By.linkText("Sign In")).click();
  await driver.sleep(2000);

  // Choose Sign in with Google
  await driver.findElement(By.css(".gap-3")).click();
  await driver.sleep(2000);

  // Enter email
  const emailInput = await driver.findElement(By.id("identifierId"));
  await emailInput.sendKeys("dgoyal5_be22@thapar.edu");
  await driver.findElement(By.id("identifierNext")).click();
  await driver.sleep(5000);

  // Enter password
  const passwordInput = await driver.findElement(By.xpath("//input[@type='password']"));
  await passwordInput.sendKeys("@RamRamJi5657dgoyal5");
  await driver.findElement(By.id("passwordNext")).click();
  await driver.sleep(25000); // Wait for redirection back to app

  // Click on Website Scanner
  await driver.findElement(By.linkText("Website Scanner")).click();
  await driver.sleep(2000);

  // Enter website URL
  const websiteInput = await driver.findElement(By.css("input[type='text']"));
  await websiteInput.sendKeys("www.canva.com");
  await driver.sleep(1000);

  // Click on Scan button
  await driver.findElement(By.xpath("/html/body/main/div/div/div[1]/div/div[2]/form/div/button")).click();
  await driver.sleep(5000); // Wait for scan to complete or start

  // Navigate to Subdomain Scanner
  await driver.findElement(By.linkText("Subdomain Scanner")).click();
  await driver.sleep(2000);
});

});
