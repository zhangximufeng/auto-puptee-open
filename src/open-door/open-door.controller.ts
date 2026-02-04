import { Controller, Get, Query, Header } from '@nestjs/common';
import { OpenDoorService } from './open-door.service';

@Controller()
export class OpenDoorController {
  constructor(private readonly openDoorService: OpenDoorService) {}

  @Get()
  health() {
    return {
      status: 'ok',
      service: 'open-door',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('open-page')
  async openPage(@Query('url') url: string) {
    if (!url) {
      return {
        success: false,
        message: '请提供 url 参数',
      };
    }

    const result = await this.openDoorService.openPage(url);

    return {
      success: result.success,
      message: result.message,
    };
  }

  @Get('screenshot')
  @Header('Content-Type', 'text/html; charset=utf-8')
  async takeScreenshot(
    @Query('fullPage') fullPage?: string,
    @Query('refresh') refresh?: string,
  ) {
    const isFullPage = fullPage !== 'false';
    const shouldRefresh = refresh !== 'false';
    
    try {
      const result = await this.openDoorService.takeScreenshot(isFullPage, shouldRefresh);

      if (!result.success || !result.imageBase64) {
        return `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>截图失败</title>
    <style>
        body {
            background: #1a1a1a;
            color: #ff4444;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            padding: 40px;
            text-align: center;
        }
        h1 {
            margin-bottom: 20px;
        }
        .error {
            background: #2a2a2a;
            padding: 20px;
            border-radius: 8px;
            display: inline-block;
            max-width: 600px;
        }
        .btn {
            display: inline-block;
            margin-top: 20px;
            padding: 10px 20px;
            background: #4CAF50;
            color: white;
            text-decoration: none;
            border-radius: 5px;
            margin: 0 10px;
        }
    </style>
</head>
<body>
    <h1>❌ 截图失败</h1>
    <div class="error">
        <p>${result.message || '未知错误'}</p>
        <a href="/screenshot?fullPage=${isFullPage}&refresh=true" class="btn">🔄 重新截图（刷新）</a>
    </div>
</body>
</html>
      `;
      }

      const html = `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>页面截图</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        body {
            background: #1a1a1a;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            padding: 20px;
            display: flex;
            flex-direction: column;
            align-items: center;
            min-height: 100vh;
        }
        .container {
            max-width: 100%;
            width: 100%;
            background: #2a2a2a;
            border-radius: 8px;
            padding: 20px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.3);
        }
        h1 {
            color: #fff;
            margin-bottom: 20px;
            text-align: center;
            font-size: 24px;
        }
        .info {
            color: #aaa;
            margin-bottom: 20px;
            text-align: center;
            font-size: 14px;
        }
        .image-container {
            margin-bottom: 20px;
            text-align: center;
            border: 1px solid #444;
            border-radius: 4px;
            overflow: hidden;
        }
        img {
            max-width: 100%;
            height: auto;
            display: block;
        }
        .actions {
            text-align: center;
            margin-top: 20px;
        }
        .btn {
            display: inline-block;
            padding: 10px 20px;
            background: #4CAF50;
            color: white;
            text-decoration: none;
            border-radius: 4px;
            margin: 0 10px;
            transition: background 0.3s;
        }
        .btn:hover {
            background: #45a049;
        }
        .btn-secondary {
            background: #2196F3;
        }
        .btn-secondary:hover {
            background: #0b7dda;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>📸 页面截图</h1>
        <div class="info">
            截图时间: ${new Date().toLocaleString('zh-CN')} |
            整页截图: ${isFullPage ? '是' : '否'} |
            已刷新: ${shouldRefresh ? '是' : '否'}
        </div>
        <div class="image-container">
            <img src="data:image/png;base64,${result.imageBase64}" alt="页面截图" />
        </div>
        <div class="actions">
            <a href="/screenshot?fullPage=true&refresh=true" class="btn">🔄 重新截图（整页，刷新）</a>
            <a href="/screenshot?fullPage=false&refresh=true" class="btn btn-secondary">📱 截图（可见区域，刷新）</a>
            <a href="/screenshot?fullPage=${isFullPage}&refresh=false" class="btn btn-secondary">📸 截图（不刷新）</a>
        </div>
    </div>
</body>
</html>
      `;
      return html;
    } catch (error: any) {
      const errorHtml = `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>截图失败</title>
    <style>
        body {
            background: #1a1a1a;
            color: #ff4444;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            padding: 40px;
            text-align: center;
        }
        h1 {
            margin-bottom: 20px;
        }
        .error {
            background: #2a2a2a;
            padding: 20px;
            border-radius: 8px;
            display: inline-block;
        }
    </style>
</head>
<body>
    <h1>❌ 截图失败</h1>
    <div class="error">
        <p>${error.message}</p>
        <p><a href="/screenshot" style="color: #4CAF50;">重试</a></p>
    </div>
</body>
</html>
      `;
      return errorHtml;
    }
  }

  @Get('open')
  async openDoor() {
    try {
      const result = await this.openDoorService.openDoor();
      return {
        success: result.success,
        message: result.message,
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || '开门操作失败',
      };
    }
  }
}
