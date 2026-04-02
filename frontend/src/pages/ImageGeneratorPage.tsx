import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Navbar } from '../components/Navbar';

interface Scene {
  sceneNumber: number;
  description: string;
  characterAction: string;
  focus: string;
  narrationText: string;
}

interface ImageResult {
  sceneNumber: number;
  imageUrl: string;
  status: 'idle' | 'generating' | 'completed' | 'failed';
  error?: string;
}

export const ImageGeneratorPage: React.FC = () => {
  const location = useLocation();
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [images, setImages] = useState<ImageResult[]>([]);
  const [generatingAll, setGeneratingAll] = useState(false);
  const [sessionId] = useState(() => `session-${Date.now()}`); // 会话ID，用于跟踪同一批次
  const [firstImageUrl, setFirstImageUrl] = useState<string>(''); // 第一张图片URL，用作风格参考
  const [useConsistentStyle, setUseConsistentStyle] = useState(true); // 是否使用一致风格
  const [fixedSeed] = useState(() => Math.floor(Math.random() * 1000000)); // 固定随机种子
  const [globalCharacterDescription, setGlobalCharacterDescription] = useState(''); // 全局角色描述
  const [globalStyleDescription, setGlobalStyleDescription] = useState(''); // 全局风格描述
  const [showGlobalSettings, setShowGlobalSettings] = useState(false); // 是否显示全局设置
  const [referenceImages, setReferenceImages] = useState<string[]>([]); // 参考图片URLs
  const [uploadingReference, setUploadingReference] = useState(false); // 是否正在上传参考图

  // 从分镜页面接收数据
  useEffect(() => {
    if (location.state?.scenes) {
      const receivedScenes = location.state.scenes as Scene[];
      setScenes(receivedScenes);
      // 初始化图片状态
      setImages(receivedScenes.map(s => ({
        sceneNumber: s.sceneNumber,
        imageUrl: '',
        status: 'idle',
      })));
      
      // 接收全局角色和风格描述
      if (location.state?.characterDescription) {
        setGlobalCharacterDescription(location.state.characterDescription);
      }
      if (location.state?.styleDescription) {
        setGlobalStyleDescription(location.state.styleDescription);
      }
    }
  }, [location.state]);

  const addNewScene = () => {
    const newSceneNumber = scenes.length > 0 ? Math.max(...scenes.map(s => s.sceneNumber)) + 1 : 1;
    const newScene: Scene = {
      sceneNumber: newSceneNumber,
      description: '',
      characterAction: '',
      focus: '',
      narrationText: '',
    };
    setScenes([...scenes, newScene]);
    setImages([...images, {
      sceneNumber: newSceneNumber,
      imageUrl: '',
      status: 'idle',
    }]);
  };

  const removeScene = (sceneNumber: number) => {
    setScenes(prev => prev.filter(s => s.sceneNumber !== sceneNumber));
    setImages(prev => prev.filter(img => img.sceneNumber !== sceneNumber));
  };

  const generateSingleImage = async (sceneNumber: number) => {
    const scene = scenes.find(s => s.sceneNumber === sceneNumber);
    if (!scene) return;

    // 更新状态为生成中
    setImages(prev => prev.map(img => 
      img.sceneNumber === sceneNumber 
        ? { ...img, status: 'generating' }
        : img
    ));

    try {
      const response = await fetch('http://localhost:8787/api/simple/images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sceneNumber: scene.sceneNumber,
          description: scene.description,
          characterAction: scene.characterAction,
          focus: scene.focus,
          characterDescription: globalCharacterDescription, // 传递全局角色描述
          styleDescription: globalStyleDescription, // 传递全局风格描述
          referenceImages: referenceImages.length > 0 ? referenceImages : undefined, // 传递参考图片
          sessionId, // 传递会话ID
          firstImageUrl: useConsistentStyle ? (firstImageUrl || undefined) : undefined, // 根据开关决定是否使用参考图
          seed: useConsistentStyle ? fixedSeed : undefined, // 使用固定种子保持一致性
        }),
      });

      if (!response.ok) {
        throw new Error('生成失败');
      }

      const data = await response.json();
      
      // 如果这是第一张图片，保存URL作为后续参考
      if (!firstImageUrl && data.imageUrl) {
        setFirstImageUrl(data.imageUrl);
        console.log('First image generated, will use as reference for subsequent images:', data.imageUrl);
      }
      
      setImages(prev => prev.map(img => 
        img.sceneNumber === sceneNumber 
          ? { ...img, imageUrl: data.imageUrl, status: 'completed' }
          : img
      ));
    } catch (err) {
      setImages(prev => prev.map(img => 
        img.sceneNumber === sceneNumber 
          ? { ...img, status: 'failed', error: err instanceof Error ? err.message : '生成失败' }
          : img
      ));
    }
  };

  const generateAllImages = async () => {
    setGeneratingAll(true);
    
    for (const scene of scenes) {
      await generateSingleImage(scene.sceneNumber);
    }
    
    setGeneratingAll(false);
  };

  const downloadSingleImage = async (sceneNumber: number, imageUrl: string) => {
    try {
      const response = await fetch(`http://localhost:8787/api/simple/download/image?url=${encodeURIComponent(imageUrl)}`);
      if (!response.ok) throw new Error('下载失败');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `scene-${String(sceneNumber).padStart(2, '0')}.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('下载失败：' + (err instanceof Error ? err.message : '未知错误'));
    }
  };

  const downloadAllImages = async () => {
    const completedImages = images.filter(img => img.status === 'completed' && img.imageUrl);
    
    if (completedImages.length === 0) {
      alert('没有可下载的图片');
      return;
    }

    try {
      const response = await fetch('http://localhost:8787/api/simple/download/zip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          images: completedImages.map(img => ({
            sceneNumber: img.sceneNumber,
            imageUrl: img.imageUrl,
          })),
        }),
      });

      if (!response.ok) throw new Error('打包失败');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `scenes-${Date.now()}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('批量下载失败：' + (err instanceof Error ? err.message : '未知错误'));
    }
  };

  const handleSceneChange = (sceneNumber: number, field: keyof Scene, value: string) => {
    setScenes(prev => prev.map(s => 
      s.sceneNumber === sceneNumber 
        ? { ...s, [field]: value }
        : s
    ));
  };

  const handleReferenceImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setUploadingReference(true);

    try {
      const uploadedUrls: string[] = [];

      for (let i = 0; i < Math.min(files.length, 3); i++) {
        const file = files[i];
        
        // 验证文件类型
        if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
          alert(`${file.name} 格式不支持，只支持 JPG、PNG、WEBP`);
          continue;
        }

        // 验证文件大小（最大 5MB）
        if (file.size > 5 * 1024 * 1024) {
          alert(`${file.name} 太大，请选择小于 5MB 的图片`);
          continue;
        }

        // 转换为 base64 data URL
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });

        uploadedUrls.push(base64);
      }

      if (uploadedUrls.length > 0) {
        setReferenceImages(prev => [...prev, ...uploadedUrls]);
        alert(`成功上传 ${uploadedUrls.length} 张参考图片`);
      }
    } catch (err) {
      alert('上传失败：' + (err instanceof Error ? err.message : '未知错误'));
    } finally {
      setUploadingReference(false);
      // 重置 input
      event.target.value = '';
    }
  };

  const removeReferenceImage = (url: string) => {
    setReferenceImages(prev => prev.filter(img => img !== url));
  };

  return (
    <>
      <Navbar />
      <div style={{ maxWidth: 1400, margin: '0 auto', padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h1>图片生成器</h1>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <button
              onClick={() => setShowGlobalSettings(!showGlobalSettings)}
              style={{
                padding: '8px 16px',
                fontSize: 14,
                backgroundColor: showGlobalSettings ? '#6c757d' : '#17a2b8',
                color: 'white',
                border: 'none',
                borderRadius: 4,
                cursor: 'pointer',
              }}
            >
              {showGlobalSettings ? '隐藏' : '显示'}全局设置
            </button>
            <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 14 }}>
              <input
                type="checkbox"
                checked={useConsistentStyle}
                onChange={(e) => setUseConsistentStyle(e.target.checked)}
              />
              保持风格一致
            </label>
            <button
              onClick={addNewScene}
              style={{
                padding: '10px 20px',
                fontSize: 16,
                backgroundColor: '#28a745',
                color: 'white',
                border: 'none',
                borderRadius: 4,
                cursor: 'pointer',
              }}
            >
              + 添加分镜
            </button>
            {scenes.length > 0 && (
              <button
                onClick={generateAllImages}
                disabled={generatingAll}
                style={{
                  padding: '10px 20px',
                  fontSize: 16,
                  backgroundColor: generatingAll ? '#ccc' : '#dc3545',
                  color: 'white',
                  border: 'none',
                  borderRadius: 4,
                  cursor: generatingAll ? 'not-allowed' : 'pointer',
                }}
              >
                {generatingAll ? '批量生成中...' : `批量生成全部 ${scenes.length} 张图片`}
              </button>
            )}
            {images.filter(img => img.status === 'completed').length > 0 && (
              <button
                onClick={downloadAllImages}
                style={{
                  padding: '10px 20px',
                  fontSize: 16,
                  backgroundColor: '#17a2b8',
                  color: 'white',
                  border: 'none',
                  borderRadius: 4,
                  cursor: 'pointer',
                }}
              >
                📦 下载全部图片 (ZIP)
              </button>
            )}
          </div>
        </div>

        {/* 全局设置区域 */}
        {showGlobalSettings && (
          <div style={{ 
            marginBottom: 20, 
            padding: 20, 
            backgroundColor: '#f8f9fa', 
            borderRadius: 8,
            border: '2px solid #007bff'
          }}>
            <h3 style={{ marginTop: 0, color: '#007bff' }}>🎨 全局设置（应用到所有场景）</h3>
            <p style={{ fontSize: 14, color: '#666', marginBottom: 15 }}>
              这些设置会被添加到每个场景的图片生成提示词中，确保所有图片的角色和风格保持一致
            </p>

            {/* 参考图片上传 */}
            <div style={{ marginBottom: 20, padding: 15, backgroundColor: 'white', borderRadius: 4, border: '1px solid #dee2e6' }}>
              <label style={{ display: 'block', marginBottom: 10, fontSize: 14, fontWeight: 'bold', color: '#495057' }}>
                📸 参考图片（推荐）
              </label>
              <p style={{ fontSize: 13, color: '#666', marginBottom: 10 }}>
                上传1-3张主角或场景的参考图片，AI会根据这些图片生成风格一致的图片。这是保持风格一致的最有效方法！
              </p>
              
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10 }}>
                <label style={{
                  padding: '8px 16px',
                  fontSize: 14,
                  backgroundColor: uploadingReference ? '#6c757d' : '#28a745',
                  color: 'white',
                  border: 'none',
                  borderRadius: 4,
                  cursor: uploadingReference ? 'not-allowed' : 'pointer',
                  display: 'inline-block',
                }}>
                  {uploadingReference ? '上传中...' : '+ 上传参考图片'}
                  <input
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    multiple
                    onChange={handleReferenceImageUpload}
                    disabled={uploadingReference || referenceImages.length >= 3}
                    style={{ display: 'none' }}
                  />
                </label>
                <small style={{ color: '#666' }}>
                  支持 JPG、PNG、WEBP，最多3张，每张最大10MB
                </small>
              </div>

              {referenceImages.length > 0 && (
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {referenceImages.map((url, index) => (
                    <div key={url} style={{ position: 'relative', width: 120, height: 120 }}>
                      <img
                        src={url}
                        alt={`参考图 ${index + 1}`}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 4, border: '2px solid #28a745' }}
                      />
                      <button
                        onClick={() => removeReferenceImage(url)}
                        style={{
                          position: 'absolute',
                          top: -8,
                          right: -8,
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          backgroundColor: '#dc3545',
                          color: 'white',
                          border: 'none',
                          cursor: 'pointer',
                          fontSize: 16,
                          lineHeight: '24px',
                          padding: 0,
                        }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <div style={{ marginBottom: 15 }}>
              <label style={{ display: 'block', marginBottom: 5, fontSize: 14, fontWeight: 'bold' }}>
                角色描述（Character Description）
              </label>
              <textarea
                value={globalCharacterDescription}
                onChange={(e) => setGlobalCharacterDescription(e.target.value)}
                placeholder="例如：一个7岁的小男孩，短棕色头发，大大的蓝色眼睛，穿着绿色T恤和蓝色短裤"
                rows={3}
                style={{ width: '100%', padding: 8, fontSize: 14 }}
              />
              <small style={{ color: '#666' }}>
                详细描述主角的外观特征（年龄、发型、发色、眼睛、服装等），确保每张图片中角色外观一致
              </small>
            </div>

            <div style={{ marginBottom: 0 }}>
              <label style={{ display: 'block', marginBottom: 5, fontSize: 14, fontWeight: 'bold' }}>
                风格描述（Style Description）
              </label>
              <textarea
                value={globalStyleDescription}
                onChange={(e) => setGlobalStyleDescription(e.target.value)}
                placeholder="例如：温暖的黄色调，圆润柔和的线条，简约温馨的家庭室内场景，柔和的自然光线"
                rows={3}
                style={{ width: '100%', padding: 8, fontSize: 14 }}
              />
              <small style={{ color: '#666' }}>
                描述整体画面风格（色调、线条、背景风格、光线等），确保所有图片视觉风格统一
              </small>
            </div>
          </div>
        )}

        {scenes.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 50, color: '#666' }}>
            <p style={{ fontSize: 18, marginBottom: 20 }}>还没有分镜</p>
            <button
              onClick={addNewScene}
              style={{
                padding: '10px 20px',
                fontSize: 16,
                backgroundColor: '#28a745',
                color: 'white',
                border: 'none',
                borderRadius: 4,
                cursor: 'pointer',
              }}
            >
              + 添加第一个分镜
            </button>
          </div>
        ) : (
          <div>
            {scenes.map((scene) => {
              const imageResult = images.find(img => img.sceneNumber === scene.sceneNumber);
              
              return (
                <div
                  key={scene.sceneNumber}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 20,
                    marginBottom: 30,
                    padding: 20,
                    border: '1px solid #ddd',
                    borderRadius: 8,
                    backgroundColor: 'white',
                  }}
                >
                  {/* 左侧：分镜输入 */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <h3>场景 {scene.sceneNumber}</h3>
                      <button
                        onClick={() => removeScene(scene.sceneNumber)}
                        style={{
                          padding: '4px 8px',
                          fontSize: 12,
                          backgroundColor: '#dc3545',
                          color: 'white',
                          border: 'none',
                          borderRadius: 4,
                          cursor: 'pointer',
                        }}
                      >
                        删除
                      </button>
                    </div>
                    
                    <div style={{ marginBottom: 10 }}>
                      <label style={{ display: 'block', marginBottom: 5, fontSize: 14, fontWeight: 'bold' }}>
                        场景描述
                      </label>
                      <textarea
                        value={scene.description}
                        onChange={(e) => handleSceneChange(scene.sceneNumber, 'description', e.target.value)}
                        rows={3}
                        style={{ width: '100%', padding: 8, fontSize: 14 }}
                      />
                    </div>

                    <div style={{ marginBottom: 10 }}>
                      <label style={{ display: 'block', marginBottom: 5, fontSize: 14, fontWeight: 'bold' }}>
                        角色动作
                      </label>
                      <textarea
                        value={scene.characterAction}
                        onChange={(e) => handleSceneChange(scene.sceneNumber, 'characterAction', e.target.value)}
                        rows={2}
                        style={{ width: '100%', padding: 8, fontSize: 14 }}
                      />
                    </div>

                    <div style={{ marginBottom: 10 }}>
                      <label style={{ display: 'block', marginBottom: 5, fontSize: 14, fontWeight: 'bold' }}>
                        画面焦点
                      </label>
                      <input
                        type="text"
                        value={scene.focus}
                        onChange={(e) => handleSceneChange(scene.sceneNumber, 'focus', e.target.value)}
                        style={{ width: '100%', padding: 8, fontSize: 14 }}
                      />
                    </div>

                    <button
                      onClick={() => generateSingleImage(scene.sceneNumber)}
                      disabled={imageResult?.status === 'generating'}
                      style={{
                        padding: '8px 16px',
                        fontSize: 14,
                        backgroundColor: imageResult?.status === 'generating' ? '#ccc' : '#007bff',
                        color: 'white',
                        border: 'none',
                        borderRadius: 4,
                        cursor: imageResult?.status === 'generating' ? 'not-allowed' : 'pointer',
                        width: '100%',
                      }}
                    >
                      {imageResult?.status === 'generating' ? '生成中（约60秒）...' : '生成图片'}
                    </button>
                  </div>

                  {/* 右侧：生成的图片 */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f5f5f5', borderRadius: 4, minHeight: 300, flex: 1 }}>
                      {imageResult?.status === 'idle' && (
                        <p style={{ color: '#999' }}>点击左侧按钮生成图片</p>
                      )}
                      {imageResult?.status === 'generating' && (
                        <p style={{ color: '#007bff' }}>生成中，请稍候...</p>
                      )}
                      {imageResult?.status === 'failed' && (
                        <p style={{ color: '#dc3545' }}>生成失败：{imageResult.error}</p>
                      )}
                      {imageResult?.status === 'completed' && imageResult.imageUrl && (
                        <img
                          src={imageResult.imageUrl}
                          alt={`Scene ${scene.sceneNumber}`}
                          style={{ maxWidth: '100%', maxHeight: 400, borderRadius: 4 }}
                        />
                      )}
                    </div>
                    {imageResult?.status === 'completed' && imageResult.imageUrl && (
                      <button
                        onClick={() => downloadSingleImage(scene.sceneNumber, imageResult.imageUrl)}
                        style={{
                          padding: '8px 16px',
                          fontSize: 14,
                          backgroundColor: '#17a2b8',
                          color: 'white',
                          border: 'none',
                          borderRadius: 4,
                          cursor: 'pointer',
                        }}
                      >
                        💾 下载图片
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
};
