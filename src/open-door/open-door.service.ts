import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import puppeteer, { Browser, Page } from 'puppeteer';
import * as path from 'path';
import * as fs from 'fs';

@Injectable()
export class OpenDoorService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OpenDoorService.name);
  private browser: Browser | null = null;
  private page: Page | null = null;
  private readonly userAgent = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';
  private currentUrl: string = ''; // 当前打开的 URL

  /**
   * 模块初始化时启动 Puppeteer 浏览器（不自动打开页面）
   */
  async onModuleInit() {
    this.logger.log(`[Puppeteer] 服务启动，正在初始化 Puppeteer 浏览器...`);
    await this.initPuppeteer();
  }

  /**
   * 模块销毁时关闭浏览器
   */
  async onModuleDestroy() {
    this.logger.log(`[Puppeteer] 服务关闭，正在关闭 Puppeteer 浏览器...`);
    await this.closePuppeteer();
  }

  /**
   * 初始化 Puppeteer 浏览器（不打开页面）
   */
  private async initPuppeteer(): Promise<void> {
    try {
      this.browser = await puppeteer.launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--disable-gpu',
          '--disable-web-security',
          '--disable-features=IsolateOrigins,site-per-process',
          '--disable-blink-features=AutomationControlled',
        ],
        ignoreHTTPSErrors: true,
      });
      
      this.logger.log(`[Puppeteer] 浏览器启动成功`);
      
      this.page = await this.browser.newPage();
      
      await this.page.setUserAgent(this.userAgent);
      this.logger.log(`[Puppeteer] 已设置 User-Agent`);

      await this.page.setViewport({
        width: 400,
        height: 700,
      });
      this.logger.log(`[Puppeteer] 已设置视口大小: 400x700`);

      this.logger.log(`[Puppeteer] 浏览器初始化完成`);
    } catch (error: any) {
      this.logger.error(`[Puppeteer] 初始化失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 关闭 Puppeteer 浏览器
   */
  private async closePuppeteer(): Promise<void> {
    try {
      if (this.browser) {
        await this.browser.close();
        this.browser = null;
        this.page = null;
        this.logger.log(`[Puppeteer] 浏览器已关闭`);
      }
    } catch (error: any) {
      this.logger.error(`[Puppeteer] 关闭浏览器失败: ${error.message}`);
    }
  }

  /**
   * 打开指定 URL 的页面
   */
  async openPage(url: string): Promise<{ success: boolean; message: string }> {
    try {
      if (!this.browser || !this.page) {
        this.logger.warn(`[Puppeteer] 浏览器未初始化，尝试重新初始化...`);
        await this.initPuppeteer();
        if (!this.page) {
          return { success: false, message: '无法初始化 Puppeteer 页面' };
        }
      }

      this.logger.log(`[Puppeteer] 正在打开页面: ${url}`);
      this.currentUrl = url;

      // 导航到目标页面
      await this.page.goto(url, {
        waitUntil: 'domcontentloaded',
        timeout: 30000,
      });

      // 等待页面稳定
      await this.page.waitForTimeout(2000);
      this.logger.log(`[Puppeteer] 页面已打开并保持运行`);

      return { success: true, message: '页面已打开' };
    } catch (error: any) {
      this.logger.error(`[Puppeteer] 打开页面失败: ${error.message}`);
      return { success: false, message: `打开页面失败: ${error.message}` };
    }
  }

  /**
   * 截图并返回 base64 编码
   * @param fullPage 是否截取整页，默认 true
   * @param refresh 是否在截图前刷新页面，默认 true
   */
  async takeScreenshot(fullPage: boolean = true, refresh: boolean = true): Promise<{ success: boolean; imageBase64?: string; message?: string }> {
    try {
      this.logger.log(`[Puppeteer] 开始截图，fullPage: ${fullPage}, refresh: ${refresh}`);

      if (!this.browser || !this.page) {
        this.logger.warn(`[Puppeteer] 浏览器或页面未初始化，尝试重新初始化...`);
        await this.initPuppeteer();
        if (!this.page) {
          return { success: false, message: '无法初始化 Puppeteer 页面' };
        }
      }

      // 检查页面是否已关闭
      try {
        const currentUrl = this.page.url();
        this.logger.debug(`[Puppeteer] 当前页面 URL: ${currentUrl}`);
      } catch (urlError: any) {
        this.logger.warn(`[Puppeteer] 页面可能已关闭，尝试重新初始化: ${urlError.message}`);
        await this.initPuppeteer();
        if (!this.page) {
          return { success: false, message: '无法重新初始化 Puppeteer 页面' };
        }
      }

      // 如果需要刷新，则刷新页面
      if (refresh && this.currentUrl) {
        this.logger.log(`[Puppeteer] 截图前刷新页面...`);
        await this.page.reload({
          waitUntil: 'domcontentloaded',
          timeout: 30000,
        });

        await this.page.waitForTimeout(2000);
      }

      // 截图并返回 base64 编码
      const imageBuffer = await this.page.screenshot({
        fullPage,
        encoding: 'base64',
      }) as string;

      this.logger.log(`[Puppeteer] 截图完成，base64 长度: ${imageBuffer.length}`);

      return {
        success: true,
        imageBase64: imageBuffer,
      };
    } catch (error: any) {
      this.logger.error(`[Puppeteer] 截图失败: ${error.message}`);
      if (error.message.includes('Session closed') || error.message.includes('Target closed')) {
        this.logger.warn(`[Puppeteer] 检测到会话关闭，尝试重新初始化浏览器并重试截图...`);
        try {
          await this.closePuppeteer();
          await this.initPuppeteer();
          return this.takeScreenshot(fullPage, refresh);
        } catch (reinitError: any) {
          this.logger.error(`[Puppeteer] 重新初始化并重试截图失败: ${reinitError.message}`);
          return { success: false, message: `截图失败，且无法自动恢复: ${reinitError.message}` };
        }
      }
      return { success: false, message: `截图失败: ${error.message}` };
    }
  }

  /**
   * 开门操作：点击按钮并等待开门成功提示
   */
  async openDoor(): Promise<{ success: boolean; message: string }> {
    try {
      if (!this.browser || !this.page) {
        throw new Error('浏览器未初始化，请先打开页面');
      }

      this.logger.log(`[开门] 开始执行开门操作`);

      // 等待页面加载完成
      await this.page.waitForFunction(
        () => document.readyState === 'complete',
        { timeout: 10000 }
      ).catch(() => {
        this.logger.warn(`[开门] 页面加载超时，继续尝试`);
      });

      // 等待一小段时间让页面稳定
      await this.page.waitForTimeout(1000);

      // 查找 class 名为 "doorControlBtn" 的按钮
      this.logger.log(`[开门] 正在查找按钮: .doorControlBtn`);
      const button = await this.page.$('.doorControlBtn');

      if (!button) {
        this.logger.error(`[开门] 未找到按钮: .doorControlBtn`);
        throw new Error('未找到开门按钮（class: doorControlBtn）');
      }

      this.logger.log(`[开门] 找到按钮，准备点击`);

      // 滚动到按钮位置
      await button.scrollIntoView();
      await this.page.waitForTimeout(500);

      // 点击按钮
      await button.click();
      this.logger.log(`[开门] 按钮已点击`);

      // 截图文件夹路径
      const screenshotDir = path.join(process.cwd(), 'screenshots');

      // 清除截图文件夹并重新创建
      if (fs.existsSync(screenshotDir)) {
        const files = fs.readdirSync(screenshotDir);
        for (const file of files) {
          fs.unlinkSync(path.join(screenshotDir, file));
        }
        this.logger.log(`[开门] 已清除截图文件夹: ${files.length} 个文件`);
      } else {
        fs.mkdirSync(screenshotDir, { recursive: true });
        this.logger.log(`[开门] 已创建截图文件夹: ${screenshotDir}`);
      }

      // 点击后立即截图保存
      let screenshotIndex = 1;
      const saveScreenshot = async () => {
        const filename = `${screenshotIndex}.png`;
        const filepath = path.join(screenshotDir, filename);
        await this.page.screenshot({ path: filepath, fullPage: true });
        this.logger.log(`[开门] 截图已保存: screenshots/${filename}`);
        screenshotIndex++;
      };

      // 点击后立即截图
      await saveScreenshot();

      // 等待最多 10 秒，查找"开门成功"文案
      this.logger.log(`[开门] 等待开门成功提示（最多 10 秒）...`);
      const successText = '开门成功';
      const timeout = 10000; // 10 秒
      const checkInterval = 1000; // 每 1 秒检查一次并截图
      const maxChecks = timeout / checkInterval; // 最多检查 10 次

      let found = false;
      for (let i = 0; i < maxChecks; i++) {
        // 等待一段时间
        await this.page.waitForTimeout(checkInterval);

        // 截图保存
        await saveScreenshot();

        // 检查页面中是否包含"开门成功"文案
        const pageContent = await this.page.evaluate(() => {
          return document.body.innerText || document.body.textContent || '';
        });

        if (pageContent.includes(successText)) {
          found = true;
          this.logger.log(`[开门] 找到开门成功提示`);
          break;
        }
      }

      if (!found) {
        this.logger.error(`[开门] 10 秒内未找到开门成功提示`);
        throw new Error('开门异常：10 秒内未检测到开门成功提示');
      }

      this.logger.log(`[开门] 开门操作成功`);
      return { success: true, message: '开门成功' };
    } catch (error: any) {
      this.logger.error(`[开门] 开门操作失败: ${error.message}`);
      throw error;
    }
  }
}
