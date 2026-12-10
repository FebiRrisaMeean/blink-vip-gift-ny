import React from 'react';
import {Avatar, VipParticles} from './Native.jsx';
import {findFriend} from './model.mjs';
import mapPreview from './assets/map-preview.webp';
const assetPathPrefix = "./assets";
const imgLogo = `${assetPathPrefix}/f548a.svg`;
const imgImage751 = `${assetPathPrefix}/map-pin-home.webp`;
const imgVector189Stroke = `${assetPathPrefix}/22949.svg`;
const imgGroup2 = `${assetPathPrefix}/1160e.svg`;
const imgGroup3 = `${assetPathPrefix}/a896f.svg`;
const imgTrail = `${assetPathPrefix}/3e052.png`;
const imgVector = `${assetPathPrefix}/2b6a7.svg`;
const imgGlyphNavFriends24 = `${assetPathPrefix}/5f2ba.svg`;
const imgGlyphMessage24 = `${assetPathPrefix}/abe54.svg`;
const imgGlyphMarket24 = `${assetPathPrefix}/c0ac6.svg`;
const imgFrame540 = `${assetPathPrefix}/52ab5.svg`;
const imgGlyphGame24 = `${assetPathPrefix}/f1e87.svg`;
const imgImage66 = `${assetPathPrefix}/map-underlay.webp`;
const imgImage67 = `${assetPathPrefix}/map-overlay.webp`;
const imgIconWeatherRain16 = `${assetPathPrefix}/aaf7e.png`;
const imgGradientBottom = `${assetPathPrefix}/b3405.svg`;
const imgLogoDark = `${assetPathPrefix}/beef8.svg`;
const imgOpenStreetMapDark = `${assetPathPrefix}/332a3.svg`;
const imgGlyphCheckin24 = `${assetPathPrefix}/bbc94.svg`;
const imgGlyphPeopleAround24 = `${assetPathPrefix}/36957.svg`;
const imgGlyphFootprints24 = `${assetPathPrefix}/59a69.svg`;
const imgGlyphLocationCursor20 = `${assetPathPrefix}/169fd.svg`;
const imgRightSide = `${assetPathPrefix}/2f068.svg`;

type LogoNotchProps = {
  className?: string;
  type?: "Variant4";
};

function LogoNotch({ className, type = "Variant4" }: LogoNotchProps) {
  return (
    <div className={className || "b30 b31 b32 b34 b35 b1 b36 b38"} data-node-id="70573:55455" style={{ backgroundImage: "linear-gradient(119.99999906090316deg, rgb(199, 255, 32) 24.849%, rgb(255, 163, 58) 52.854%, rgb(255, 0, 212) 102.14%)" }}>
      <div className="b0 b1 b2 b3" data-node-id="70573:55456" data-name="logo">
        <img alt="" className="b4 b5 b6 b7 b8" src={imgLogo} />
      </div>
    </div>
  );
}

type HomeIndicatorProps = {
  className?: string;
  darkMode?: "False";
};

function HomeIndicator({ className, darkMode = "False" }: HomeIndicatorProps) {
  return (
    <div className={className || "b226 b1 b82"} data-node-id="1525:11080">
      <div className="b15 b4 b68 b43 b44 b45 b36 b46" data-node-id="1525:11081" data-name="Home Indicator" />
    </div>
  );
}

type PinTimeProps = {
  className?: string;
  size?: "S";
  type?: "m";
};

function PinTime({ className, size = "S", type = "m" }: PinTimeProps) {
  return (
    <div className={className || "b16 b30 b31 b71 b648 b32 b1 b66"} data-node-id="104495:70175">
      <p className="b522 b162 b263 b523 b1 b2 b262 b163" data-node-id="104495:70176">
        22
      </p>
      <div className="b31 b71 b524 b525 b52 b86 b1 b2 b122 b526 b22" data-node-id="104495:70177">
        <p className="b527">мин</p>
      </div>
    </div>
  );
}

type PinPlacesProps = {
  className?: string;
  size?: "24";
  type?: "home";
};

function PinPlaces({ className, size = "24", type = "home" }: PinPlacesProps) {
  return (
    <div className={className || "b69 b1 b40"} data-node-id="108974:4993">
      <div className="b4 b528 b529 b530 b531" data-node-id="108974:4994" data-name="Vector 189 (Stroke)">
        <img alt="" className="b4 b5 b6 b7 b8" src={imgVector189Stroke} />
      </div>
      <div className="b15 b47 b4 b532 b45 b49 b533" data-node-id="108974:4995" data-name="image 751">
        <div className="b4 b6 b201 b117">
          <img alt="" className="b4 b534 b535 b7 b536 b537" src={imgImage751} />
        </div>
      </div>
    </div>
  );
}

type PinDirectionProps = {
  className?: string;
  size?: "24";
};

function PinDirection({ className, size = "24" }: PinDirectionProps) {
  return (
    <div className={className || "b1 b40"} data-node-id="104375:16204">
      <div className="b4 b538 b539 b540 b541" data-node-id="104375:16210">
        <img alt="" className="b4 b5 b6 b7 b8" src={imgGroup2} />
      </div>
    </div>
  );
}

type PinLeftIconProps = {
  className?: string;
  property1?: "direction";
  size?: "16";
};

function PinLeftIcon({ className, property1 = "direction", size = "16" }: PinLeftIconProps) {
  return (
    <div className={className || "b1 b48"} data-node-id="104231:70757">
      <div className="b4 b270 b509 b148 b542" data-node-id="I104231:70720;104231:15738">
        <img alt="" className="b4 b5 b6 b7 b8" src={imgGroup3} />
      </div>
    </div>
  );
}

type PinTrailProps = {
  className?: string;
  size?: "S";
};

function PinTrail({ className, size = "S" }: PinTrailProps) {
  return (
    <div className={(className || "b618 b1 b621") + " map-motion-trail"} data-node-id="104231:70578">
      <svg className="map-trail-filter" width="0" height="0" aria-hidden="true">
        <filter id="map-trail-ripple" x="-15%" y="-15%" width="130%" height="130%">
          <feTurbulence type="fractalNoise" baseFrequency=".032 .073" numOctaves="2" seed="5"
            result="ripple">
            <animate attributeName="baseFrequency" values=".032 .073;.039 .051;.032 .073" dur="1.1s" repeatCount="indefinite"/>
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="ripple" scale="10" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div className="b4 b31 b6 b32 b52" data-node-id="104231:15768" style={{ containerType: "size" }}>
        <div className="b276 b56 b543 b544 b545">
          <div className="b1 b8" data-name="Trail">
            <img alt="" className="b4 b6 b7 b116 b117 b8" src={imgTrail} />
          </div>
        </div>
      </div>
      <span className="map-trail-glints" aria-hidden="true">
        {[0,1,2,3,4,5,6].map(index => <i key={index} style={{'--trail-index': index} as React.CSSProperties} />)}
      </span>
    </div>
  );
}

function Glyph({ className }: { className?: string }) {
  return (
    <div className={className || "b69 b1 b40"} data-node-id="92426:65219" data-name="glyph">
      <div className="b47 b4 b217 b39 b69 b218 b49" data-node-id="92426:65220" data-name="glyph_location_24">
        <div className="b4 b12 b219 b220 b221" data-node-id="92426:65221" data-name="Vector">
          <img alt="" className="b4 b5 b6 b7 b8" src={imgVector} />
        </div>
      </div>
    </div>
  );
}

type TabBarProps = {
  className?: string;
  property1?: "with text";
};

function TabBar({ className, property1 = "with text" }: TabBarProps) {
  return (
    <div className={className || "b206 b207 b208 b209 b107 b30 b31 b150 b32 b210 b211 b212 b1 b70"} data-node-id="107036:15664">
      <div className="b30 b31 b71 b75 b32 b52 b213 b214 b1 b2 b215" data-node-id="107036:15665" data-name="Tab 1">
        <div className="b4 b216 b6 b36" data-node-id="107036:15666" data-name="Selection" />
        <Glyph className="b69 b1 b2 b40" />
        <p className="b16 b17 b63 b64 b222 b20 b1 b2 b223 b22 b23 b224 b225" data-node-id="107036:15668">
          карта
        </p>
      </div>
      <div className="b30 b31 b71 b75 b32 b52 b213 b214 b1 b2 b215" data-node-id="107036:15669" data-name="Tab 2">
        <div className="b4 b216 b6 b36" data-node-id="107036:15670" data-name="Selection" />
        <div className="b69 b1 b2 b40" data-node-id="107036:15671" data-name="glyph/nav friends/24">
          <div className="b4 b39 b40 b41" data-node-id="I107036:15671;15719:323796" data-name="glyph_nav_friends_24">
            <img alt="" className="b4 b5 b6 b7 b8" src={imgGlyphNavFriends24} />
          </div>
        </div>
        <p className="b16 b17 b63 b64 b222 b20 b1 b2 b223 b95 b22 b224 b225" data-node-id="107036:15672">
          друзья
        </p>
      </div>
      <div className="b30 b31 b71 b75 b32 b52 b213 b214 b1 b2 b215" data-node-id="107036:15673" data-name="Tab 3">
        <div className="b69 b1 b2 b40" data-node-id="107036:15674" data-name="glyph/message/24">
          <img alt="" className="b4 b5 b6 b7 b8" src={imgGlyphMessage24} />
        </div>
        <div className="b4 b216 b6 b36" data-node-id="107036:15675" data-name="Selection" />
        <p className="b16 b17 b63 b64 b222 b20 b1 b2 b223 b95 b22 b224 b225" data-node-id="107036:15676">
          чаты
        </p>
      </div>
      <div className="b30 b31 b71 b75 b32 b52 b213 b214 b1 b2 b215" data-node-id="107036:15677" data-name="Tab 4">
        <div className="b1 b2 b40" data-node-id="107036:15679" data-name="glyph/market/24">
          <div className="b4 b39 b40 b41" data-node-id="I107036:15679;115927:23904" data-name="glyph_market_24">
            <img alt="" className="b4 b5 b6 b7 b8" src={imgGlyphMarket24} />
          </div>
        </div>
        <p className="b16 b17 b63 b64 b222 b20 b1 b2 b223 b95 b22 b224 b225" data-node-id="107036:15680">
          маркет
        </p>
      </div>
      <div className="b30 b31 b71 b75 b32 b52 b213 b214 b1 b2 b215" data-node-id="107036:15681" data-name="Tab 5">
        <div className="b4 b216 b6 b36" data-node-id="107036:15682" data-name="Selection" />
        <div className="b1 b2 b40" data-node-id="107036:15683">
          <div className="b4 b39 b40 b41" data-node-id="107036:15684">
            <span aria-hidden className="b4 b5 b6 b7 b8 synthetic-pin synthetic-pin--lavender">Т</span>
          </div>
        </div>
        <p className="b16 b17 b63 b64 b222 b20 b1 b2 b223 b95 b22 b224 b225" data-node-id="107036:15685">
          ты
        </p>
      </div>
    </div>
  );
}

type StepsProps = {
  className?: string;
  property1?: "your steps";
};

function Steps({ className, property1 = "your steps" }: StepsProps) {
  return (
    <div className={className || "b593 b594 b208 b595 b107 b30 b31 b143 b32 b52 b34 b302 b1 b256 b596"} data-node-id="107049:15673">
      <div className="b69 b1 b2 b48" data-node-id="107049:15674" data-name="glyph/steps/16">
        <div className="b15 b47 b4 b45 b48 b49" data-node-id="I107049:15674;15497:209780" data-name="glyph_steps_16">
          <div className="b15 b47 b4 b45 b48 b49" data-node-id="I107049:15674;15497:209781">
            <img alt="" className="b4 b5 b6 b7 b8" src={imgFrame540} />
          </div>
        </div>
      </div>
      <div className="b30 b31 b32 b52 b1 b2" data-node-id="107049:15675" data-name="text">
        <div className="b16 b31 b71 b17 b52 b86 b64 b20 b1 b2 b262 b163 b22 b66" data-node-id="107049:15676">
          <p className="b263 b546">{`345 шагов · 9 место  `}</p>
        </div>
      </div>
    </div>
  );
}

function Button({ className }: { className?: string }) {
  return (
    <div className={className || "b207 b69 b1 b587 b493"} data-node-id="107036:15615" data-name="button">
      <div className="b4 b408 b69 b40 b508" data-node-id="107036:15616" data-name="glyph/game/24">
        <img alt="" className="b4 b5 b6 b7 b8" src={imgGlyphGame24} />
      </div>
    </div>
  );
}

function PinAvatar({id, vip}: {id: string; vip: boolean}) {
  return <>
    <Avatar friend={findFriend(id)} className="map-pin-avatar" />
    {vip && <><span className="map-pin-foil" aria-hidden="true" /><VipParticles /></>}
  </>;
}

export default function Component({artwork, vipIds = []}: {artwork?: string; vipIds?: string[]}) {
  return (
    <div className="b42 b69 b1 b547 b8" data-node-id="111805:64774" data-name="карта">
      <div className="b47 b4 b42 b286 b39 b69 b49 b82" data-node-id="111805:64775" data-name="MapView - BlinkMaps">
        <div className="b4 b286 b548 b41 b549" data-node-id="I111805:64775;82209:26099" data-name="image 66">
          <div aria-hidden className="b4 b6 b117">
            {artwork ? <img alt="" className={'applied-map-artwork'} src={artwork}/> : <>
              <img alt="" className="b4 b7 b116 b8" src={imgImage66} />
              <img alt="" className="b4 b7 b116 b8 map-overlay-image map-preview-image" src={mapPreview} />
              <img alt="" className="b4 b7 b116 b8 map-overlay-image" src={imgImage67} fetchPriority="high" />
            </>}
          </div>
        </div>
      </div>
      <div className="b4 b286 b39 b41 b82" data-node-id="111805:64776" data-name="Gradient">
        <div className="b4 b424 b550 b551 b552 b553 b554 b555 b556 b557 b558 b559" data-node-id="111805:64778" style={{ maskImage: `url("${imgGradientBottom}")` }} data-name="gradient bottom" />
      </div>
      <div className="b4 b9 b408 b560" data-node-id="111805:64806">
        <div className="b4 b42 b561 b408 b562 b563 b564 b565" data-node-id="111805:64807" data-name="BubbleText" />
        <div className="b4 b42 b561 b566 b562 b563 b560 b567" data-node-id="111805:64808" data-name="BubbleText" />
        <div className="b15 b16 b4 b568 b62 b86 b569 b64 b20 b562 b570 b571 b22 b572 b573" data-node-id="111805:64809">
          <p className="b263 b574">выставка</p>
          <p className="b263">в anna nova</p>
        </div>
      </div>
      <div className="b4 b9 b307 b575" data-node-id="111805:64810" data-name="MapLogoDark">
        <div className="b15 b4 b576 b577 b578 b579" data-node-id="111805:64811" data-name="LogoDark">
          <div className="b4 b580">
            <img alt="" className="b5 b7 b8" src={imgLogoDark} />
          </div>
        </div>
        <div className="b4 b581 b582 b575 b583" data-node-id="111805:64814" data-name="OpenStreetMapDark">
          <img alt="" className="b4 b5 b6 b7 b8" src={imgOpenStreetMapDark} />
        </div>
      </div>
      <div className="b4 b584 b39 b228 b82" data-node-id="111805:64817" data-name="top">
        <div className="b4 b30 b31 b71 b150 b231 b585 b80 b586" data-node-id="I111805:64817;107049:15734" data-name="toolbar">
          <div className="b207 b69 b1 b587 b2 b493" data-node-id="I111805:64817;107049:15734;118961:28619" data-name="button">
            <div className="b4 b408 b69 b40 b508" data-node-id="I111805:64817;107049:15734;118961:28619;107036:15616" data-name="glyph/checkin/24">
              <div className="b15 b47 b4 b45 b40 b49" data-node-id="I111805:64817;107049:15734;118961:28619;107036:15616;87287:117271" data-name="glyph_checkin_24">
                <img alt="" className="b4 b5 b6 b7 b8" src={imgGlyphCheckin24} />
              </div>
            </div>
          </div>
          <div className="b207 b69 b1 b587 b2 b493" data-node-id="I111805:64817;107049:15734;118961:27802" data-name="button">
            <div className="b4 b408 b69 b40 b508" data-node-id="I111805:64817;107049:15734;118961:27802;107036:15616" data-name="glyph/people_around/24">
              <img alt="" className="b4 b5 b6 b7 b8" src={imgGlyphPeopleAround24} />
            </div>
          </div>
          <Button className="b207 b69 b1 b587 b2 b493" />
        </div>
        <div className="b4 b30 b31 b74 b39 b109 b411 b41 b82" data-node-id="I111805:64817;107049:15735" data-name="NavTop">
          <div className="b30 b31 b136 b71 b113 b74 b137 b1" data-node-id="I111805:64817;107049:15736" data-name="Content">
            <div className="b30 b31 b71 b588 b74 b1 b2" data-node-id="I111805:64817;107049:15737" data-name="Location">
              <p className="b383 b384 b16 b589 b386 b61 b62 b232 b64 b1 b2 b233 b163 b234 b590 b591" data-node-id="I111805:64817;107049:15738">
                москва
              </p>
              <div className="b30 b31 b134 b74 b592 b1 b2" data-node-id="I111805:64817;107049:15739" data-name="Conditions">
                <div className="b30 b31 b143 b32 b1 b2" data-node-id="I111805:64817;107049:15740" data-name="Conditions">
                  <p className="b16 b61 b62 b63 b1 b2 b65 b163 b22 b66" data-node-id="I111805:64817;107049:15743">
                    09:53
                  </p>
                </div>
                <div className="b30 b31 b143 b32 b1 b2" data-node-id="I111805:64817;107049:15744" data-name="Conditions">
                  <div className="b1 b2 b48" data-node-id="I111805:64817;107049:15745" data-name="icon">
                    <div className="b4 b39 b48 b41" data-node-id="I111805:64817;107049:15746" data-name="icon_weather_rain_16">
                      <img alt="" className="b4 b6 b7 b116 b117 b8" src={imgIconWeatherRain16} />
                    </div>
                  </div>
                  <p className="b16 b61 b62 b63 b1 b2 b65 b163 b22 b66" data-node-id="I111805:64817;107049:15747">
                    -15 °С
                  </p>
                </div>
              </div>
            </div>
            <Steps className="b593 b594 b208 b595 b107 b30 b31 b143 b32 b52 b34 b302 b1 b256 b596 b2" />
          </div>
        </div>
      </div>
      <div className="b4 b30 b31 b71 b597 b32 b39 b598 b82" data-node-id="111805:64818" data-name="tab_bar + button_group">
        <div className="b30 b31 b599 b32 b304 b242 b80 b1 b2 b82" data-node-id="I111805:64818;107049:15967" data-name="tools_2_row">
          <div className="b593 b594 b208 b595 b107 b30 b31 b71 b312 b74 b52 b254 b600 b1 b92 b596 b2" data-node-id="I111805:64818;107049:15967;107036:15619" data-name="button_my_world">
            <div className="b30 b31 b143 b32 b1 b2" data-node-id="I111805:64818;107049:15967;107036:15619;107036:15623">
              <div className="b69 b1 b2 b40" data-node-id="I111805:64818;107049:15967;107036:15619;107036:15624" data-name="glyph/footprints/24">
                <div className="b4 b39 b40 b41" data-node-id="I111805:64818;107049:15967;107036:15619;107036:15624;17711:353467" data-name="glyph_footprints_24">
                  <img alt="" className="b4 b5 b6 b7 b8" src={imgGlyphFootprints24} />
                </div>
              </div>
              <div className="b16 b31 b71 b149 b52 b86 b64 b20 b1 b2 b123 b601 b66" data-node-id="I111805:64818;107049:15967;107036:15619;107036:15625">
                <p className="b121">мой мир</p>
              </div>
            </div>
          </div>
          <div className="b593 b594 b208 b595 b107 b30 b31 b71 b312 b32 b52 b602 b600 b1 b92 b596 b2 b379" data-node-id="I111805:64818;107049:15967;107036:15620" data-name="NavCheckinLocation">
            <div className="b69 b1 b2 b40" data-node-id="I111805:64818;107049:15967;107036:15620;27643:89392" data-name="glyph/location_cursor/20">
              <img alt="" className="b4 b5 b6 b7 b8" src={imgGlyphLocationCursor20} />
            </div>
          </div>
        </div>
        <TabBar className="b206 b207 b208 b209 b107 b30 b31 b150 b32 b210 b211 b212 b1 b70 b2" />
      </div>
      <div className="b15 b47 b4 b603 b604 b67 b605" data-node-id="112414:18664" data-name="_Pin_base" data-review-label="Пин С">
        <div className="b4 b42 b39 b604 b606 b67 b41" data-node-id="I112414:18664;107289:2064" data-name="back" />
        <div className="b15 b47 b4 b45 b440 b141 b49" data-node-id="I112414:18664;104041:17701" data-name="_Pin_avatar">
          <PinAvatar id="sonya" vip={vipIds.includes('sonya')} />
        </div>
      </div>
      <div className="b4 b616 b494 b617 map-moving-pin" data-node-id="112414:18665" data-name="Pin" data-review-label="Пин М">
        <PinTrail className="b4 b618 b619 b620 b621" />
        <div className="b4 b6 b199" data-node-id="I112414:18665;104231:70654;104142:70443" data-name="_Pin_base">
          <div className="b4 b42 b39 b199 b606 b494 b41" data-node-id="I112414:18665;104231:70654;104142:70443;107289:2050" data-name="back" />
          <div className="b15 b47 b4 b45 b256 b114 b49" data-node-id="I112414:18665;104231:70654;104142:70443;104041:17695" data-name="_Pin_avatar">
            <PinAvatar id="misha" vip={vipIds.includes('misha')} />
          </div>
        </div>
        <PinLeftIcon className="b4 b630 b48 b586" />
      </div>
      <div className="b4 b631 b632 b633" data-node-id="112414:18666" data-name="Pin" data-review-label="Пин Л">
        <div className="b4 b6 b634" data-node-id="I112414:18666;104375:26058;104375:16127" data-name="_Pin_base">
          <div className="b4 b42 b39 b634 b606 b632 b41" data-node-id="I112414:18666;104375:26058;104375:16127;107289:2041" data-name="back" />
          <div className="b15 b47 b4 b45 b635 b138 b49" data-node-id="I112414:18666;104375:26058;104375:16127;104041:17697" data-name="_Pin_avatar">
            <PinAvatar id="lera" vip={vipIds.includes('lera')} />
          </div>
        </div>
        <div className="b4 b644 b40 b645" data-node-id="I112414:18666;104375:26058;104375:16182" data-name="_pin/left_icon">
          <PinPlaces className="b15 b47 b4 b45 b69 b40 b49" />
        </div>
        <div className="b4 b30 b31 b217 b32 b52 b646 b645 b647" data-node-id="I112414:18666;104375:26058;107742:14913" data-name="_pin/right">
          <PinTime className="b16 b30 b31 b71 b648 b32 b1 b2 b66" />
        </div>
      </div>
      <HomeIndicator className="b4 b226 b39 b227 b82" />
      <div className="b4 b236 b39 b69 b41 b82" data-node-id="111805:64820" data-name="StatusBar">
        <div className="b4 b9 b10 b11" data-node-id="I111805:64820;2604:14897" data-name="Left Side">
          <div className="b4 b12 b10 b13 b11 b14" data-node-id="I111805:64820;2604:14898" data-name="_StatusBar-time">
            <p className="b15 b16 b4 b17 b18 b19 b10 b20 b21 b163 b22 b24 b25 b14" data-node-id="I111805:64820;2604:14898;839:7100" style={{ fontFeatureSettings: '"case" 1' }}>
              4:20
            </p>
          </div>
        </div>
        <div className="b4 b26 b27 b28 b29" data-node-id="I111805:64820;2604:14899" data-name="Right Side">
          <img alt="" className="b4 b5 b6 b7 b8" src={imgRightSide} />
        </div>
        <LogoNotch className="b15 b4 b30 b31 b32 b33 b34 b35 b36 b37 b38" />
      </div>
    </div>
  );
}
