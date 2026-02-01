import { useState, useEffect } from 'react'
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import './App.css'

// 마커 아이콘 설정
const locationIcon = L.divIcon({
  className: 'custom-marker',
  html: `<div class="marker-pin"></div><div class="marker-pulse"></div>`,
  iconSize: [30, 30],
  iconAnchor: [15, 15]
})

// 지도 중심 변경 컴포넌트
function MapUpdater({ center }: { center: [number, number] }) {
  const map = useMap()
  useEffect(() => {
    map.setView(center, 13, { animate: true })
  }, [center, map])
  return null
}

// 상태 타입
type ConnectionStatus = 'disconnected' | 'connecting' | 'connected'

interface LocationInfo {
  city: string
  country: string
  countryCode: string
  lat: number
  lon: number
}

function App() {
  const [status, setStatus] = useState<ConnectionStatus>('disconnected')
  const [ip, setIp] = useState<string>('---.---.---.---')
  const [location, setLocation] = useState<LocationInfo>({
    city: '위치 확인 중...',
    country: '',
    countryCode: '',
    lat: 37.5665,  // 서울 기본값
    lon: 126.9780
  })
  const [downloadSpeed, setDownloadSpeed] = useState<number>(0)
  const [uploadSpeed, setUploadSpeed] = useState<number>(0)
  const [ping, setPing] = useState<number>(0)
  const [connectionTime, setConnectionTime] = useState<number>(0)
  const [isLicensed, setIsLicensed] = useState<boolean>(false)
  const [licenseKey, setLicenseKey] = useState<string>('')
  const [copied, setCopied] = useState<boolean>(false)
  const [hideLocation, setHideLocation] = useState<boolean>(false)
  const [hideBanner, setHideBanner] = useState<boolean>(false)

  // IP 및 위치 정보 가져오기
  const fetchIPAndLocation = async () => {
    // ip-api.com 사용 (더 정확한 위치 제공)
    try {
      const response = await fetch('http://ip-api.com/json/?fields=status,message,country,countryCode,city,lat,lon,query')
      const data = await response.json()
      if (data.status === 'success') {
        setIp(data.query)
        setLocation({
          city: data.city || '서울',
          country: data.country || '대한민국',
          countryCode: data.countryCode || 'KR',
          lat: data.lat || 37.5665,
          lon: data.lon || 126.9780
        })
        return
      }
    } catch {
      // ip-api 실패시 다음 API 시도
    }

    // 백업: ipapi.co
    try {
      const response = await fetch('https://ipapi.co/json/')
      const data = await response.json()
      setIp(data.ip)
      setLocation({
        city: data.city || '서울',
        country: data.country_name || '대한민국',
        countryCode: data.country_code || 'KR',
        lat: data.latitude || 37.5665,
        lon: data.longitude || 126.9780
      })
    } catch {
      try {
        const ipResponse = await fetch('https://api.ipify.org?format=json')
        const ipData = await ipResponse.json()
        setIp(ipData.ip)
        setLocation({ city: '서울', country: '대한민국', countryCode: 'KR', lat: 37.5665, lon: 126.9780 })
      } catch {
        setIp('Error')
        setLocation({ city: '알 수 없음', country: '', countryCode: '', lat: 37.5665, lon: 126.9780 })
      }
    }
  }

  // 속도/핑 측정 (데모용 시뮬레이션)
  const measureNetwork = () => {
    const baseDown = 80 + Math.random() * 40
    const baseUp = 40 + Math.random() * 20
    const basePing = 8 + Math.random() * 10

    setDownloadSpeed(Math.round(baseDown))
    setUploadSpeed(Math.round(baseUp))
    setPing(Math.round(basePing))
  }

  // 초기 위치 로드
  useEffect(() => {
    if (isLicensed) {
      fetchIPAndLocation()
    }
  }, [isLicensed])

  // 연결 시간 카운터
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>
    if (status === 'connected') {
      interval = setInterval(() => {
        setConnectionTime(prev => prev + 1)
        measureNetwork()
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [status])

  // 연결/해제 토글
  const toggleConnection = async () => {
    if (status === 'disconnected') {
      setStatus('connecting')
      await fetchIPAndLocation()
      measureNetwork()
      setTimeout(() => {
        setStatus('connected')
        setConnectionTime(0)
      }, 1500)
    } else if (status === 'connected') {
      setStatus('disconnected')
      setConnectionTime(0)
      setDownloadSpeed(0)
      setUploadSpeed(0)
      setPing(0)
    }
  }

  // IP 복사
  const copyIP = () => {
    navigator.clipboard.writeText(ip)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // 시간 포맷
  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  // 국가 플래그 이모지
  const getFlag = (countryCode: string) => {
    if (!countryCode) return '🌍'
    const codePoints = countryCode
      .toUpperCase()
      .split('')
      .map(char => 127397 + char.charCodeAt(0))
    return String.fromCodePoint(...codePoints)
  }

  // 라이선스 활성화
  const activateLicense = () => {
    if (licenseKey.trim().length > 0) {
      setIsLicensed(true)
    }
  }

  // 라이선스 입력 화면
  if (!isLicensed) {
    return (
      <div className="app-container">
        <div className="license-screen">
          <div className="logo-section">
            <div className="logo">🛡️</div>
            <h1>스텔스AI VPN</h1>
            <p className="subtitle">한국 고정 IP 서비스</p>
          </div>

          <div className="license-form">
            <label>라이선스 키</label>
            <input
              type="text"
              placeholder="XXXX-XXXX-XXXX-XXXX"
              value={licenseKey}
              onChange={(e) => setLicenseKey(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && activateLicense()}
            />
            <button className="activate-btn" onClick={activateLicense}>
              활성화
            </button>
          </div>

          <div className="license-footer">
            <p>라이선스가 없으신가요? <a href="https://stealthai.kr/pricing" target="_blank">구매하기</a></p>
          </div>
        </div>
      </div>
    )
  }

  // 메인 화면
  return (
    <div className="app-container">
      {/* 실제 지도 섹션 */}
      <div className="location-section">
        <div className={`map-container ${hideLocation ? 'hidden' : ''}`}>
          <MapContainer
            center={[location.lat, location.lon]}
            zoom={13}
            scrollWheelZoom={false}
            zoomControl={false}
            dragging={false}
            doubleClickZoom={false}
            attributionControl={false}
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
            />
            <Marker position={[location.lat, location.lon]} icon={locationIcon} />
            <MapUpdater center={[location.lat, location.lon]} />
          </MapContainer>
        </div>

        {/* 위치 가리기 오버레이 */}
        {hideLocation && (
          <div className="location-hidden-overlay">
            <span>🔒</span>
            <p>위치 숨김</p>
          </div>
        )}

        <div className="location-info">
          <div className="location-text">
            <span className="location-icon">{getFlag(location.countryCode)}</span>
            <span className="location-name">{hideLocation ? '위치 숨김' : location.city}</span>
            {!hideLocation && location.country && <span className="location-detail">{location.country}</span>}
          </div>

          <div className="location-controls">
            <button
              className={`hide-btn ${hideLocation ? 'active' : ''}`}
              onClick={() => setHideLocation(!hideLocation)}
              title={hideLocation ? '위치 표시' : '위치 숨기기'}
            >
              {hideLocation ? '👁️' : '🙈'}
            </button>

            <div className={`connection-badge ${status}`}>
              <span className={`badge-dot ${status === 'connecting' ? 'connecting' : ''}`}></span>
              {status === 'connected' ? '보호됨' : status === 'connecting' ? '연결 중' : '미연결'}
            </div>
          </div>
        </div>
      </div>

      {/* 흘러가는 후기 배너 */}
      {!hideBanner && (
        <div className="testimonial-banner">
          <button className="banner-hide-btn" onClick={() => setHideBanner(true)} title="배너 숨기기">×</button>
          <div className="testimonial-track">
            <div className="testimonial-slide">
              <span className="testimonial-icon">👨‍💻</span>
              <span className="testimonial-text">"해외에서도 한국 IP로 업무 가능"</span>
            </div>
            <div className="testimonial-slide">
              <span className="testimonial-icon">🎮</span>
              <span className="testimonial-text">"게임 핑이 확실히 줄었어요"</span>
            </div>
            <div className="testimonial-slide">
              <span className="testimonial-icon">📺</span>
              <span className="testimonial-text">"넷플릭스 한국 콘텐츠 시청 완료"</span>
            </div>
            <div className="testimonial-slide">
              <span className="testimonial-icon">🔒</span>
              <span className="testimonial-text">"보안이 확실해서 안심됩니다"</span>
            </div>
            <div className="testimonial-slide">
              <span className="testimonial-icon">⚡</span>
              <span className="testimonial-text">"속도 저하 없이 쾌적하게 사용 중"</span>
            </div>
            <div className="testimonial-slide">
              <span className="testimonial-icon">👨‍💻</span>
              <span className="testimonial-text">"해외에서도 한국 IP로 업무 가능"</span>
            </div>
            <div className="testimonial-slide">
              <span className="testimonial-icon">🎮</span>
              <span className="testimonial-text">"게임 핑이 확실히 줄었어요"</span>
            </div>
            <div className="testimonial-slide">
              <span className="testimonial-icon">📺</span>
              <span className="testimonial-text">"넷플릭스 한국 콘텐츠 시청 완료"</span>
            </div>
          </div>
        </div>
      )}

      {/* 연결 버튼 */}
      <div className="connect-section">
        <div className="connect-wrapper">
          <button
            className={`connect-btn ${status}`}
            onClick={toggleConnection}
            disabled={status === 'connecting'}
          >
            <div className="btn-inner">
              <div className="btn-icon">
                {status === 'connecting' ? (
                  <div className="spinner"></div>
                ) : status === 'connected' ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M20 6L9 17l-5-5"/>
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polygon points="5,3 19,12 5,21"/>
                  </svg>
                )}
              </div>
              <span className="btn-text">
                {status === 'connecting' ? '연결 중...' : status === 'connected' ? '연결됨' : '연결하기'}
              </span>
            </div>
          </button>

          <div className="connect-hint">
            {status === 'disconnected' && '탭하여 연결'}
            {status === 'connecting' && '서버 연결 중...'}
            {status === 'connected' && '안전하게 보호되고 있습니다'}
          </div>
        </div>
      </div>

      {/* IP 표시 */}
      <div className="ip-section">
        <div className="ip-label">내 고정 IP</div>
        <div className="ip-box" onClick={hideLocation ? undefined : copyIP} style={{ cursor: hideLocation ? 'default' : 'pointer' }}>
          <span className="ip-address">{hideLocation ? '•••.•••.•••.•••' : ip}</span>
          {!hideLocation && (
            <button className="copy-btn">
              {copied ? '✓' : '📋'}
            </button>
          )}
        </div>
        {copied && <span className="copied-toast">복사됨!</span>}
      </div>

      {/* 네트워크 통계 */}
      <div className="stats-section">
        <div className="stat-card">
          <div className="stat-icon download">↓</div>
          <div className="stat-value">{downloadSpeed}</div>
          <div className="stat-unit">Mbps</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon upload">↑</div>
          <div className="stat-value">{uploadSpeed}</div>
          <div className="stat-unit">Mbps</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon ping">⚡</div>
          <div className="stat-value">{ping}</div>
          <div className="stat-unit">ms</div>
        </div>
      </div>

      {/* 연결 시간 */}
      {status === 'connected' && (
        <div className="connection-time">
          연결 시간 <span>{formatTime(connectionTime)}</span>
        </div>
      )}

      {/* 하단 정보 */}
      <div className="footer-section">
        <div className="protocol-info">
          <span className="protocol-dot"></span>
          WireGuard Protocol • 암호화 연결
        </div>
      </div>
    </div>
  )
}

export default App
