import React from 'react';

import styles from './index.module.scss';

const Component = () => {
  return (
    <div className={styles.frame}>
      <p className={styles.text}>单张最宽，不超过303,宽度随图片可以缩小</p>
      <div className={styles.rectangle5220} />
      <div className={styles.rectangle5221} />
      <div className={styles.frame67}>
        <p className={styles.text2}>单张最高，高度不可超过208，根据图片自动缩</p>
        <div className={styles.autoWrapper}>
          <div className={styles.rectangle4146} />
          <div className={styles.rectangle4147} />
        </div>
      </div>
      <div className={styles.frame68}>
        <p className={styles.text2}>两张</p>
        <div className={styles.group1000006646}>
          <div className={styles.rectangle52212} />
          <div className={styles.rectangle5222} />
        </div>
      </div>
      <div className={styles.frame69}>
        <p className={styles.text3}>三张</p>
        <div className={styles.group1000006647}>
          <div className={styles.rectangle5223} />
          <div className={styles.rectangle52213} />
          <div className={styles.rectangle52222} />
        </div>
      </div>
      <div className={styles.frame70}>
        <p className={styles.text2}>视频</p>
        <div className={styles.rectangle52202}>
          <img
            src="../image/mfly7myj-5l1cz0m.svg"
            className={styles.group1000004710}
          />
        </div>
      </div>
      <div className={styles.frame71}>
        <p className={styles.text4}>视频</p>
        <div className={styles.group1000006573}>
          <div className={styles.autoWrapper2}>
            <div className={styles.rectangle41472} />
            <p className={styles.a446}>4:46</p>
          </div>
          <img src="../image/mfly7myj-kamliuj.svg" className={styles.mute} />
        </div>
      </div>
    </div>
  );
}

export default Component;
