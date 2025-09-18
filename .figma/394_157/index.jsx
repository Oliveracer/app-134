import React from 'react';

import styles from './index.module.scss';

const Component = () => {
  return (
    <div className={styles.group1000006679}>
      <div className={styles.autoWrapper}>
        <p className={styles.text}>直播</p>
        <div className={styles.ellipse582}>
          <img
            src="../image/mfkjmw5k-c1v6q2h.svg"
            className={styles.presentation01}
          />
        </div>
      </div>
      <div className={styles.autoWrapper2}>
        <p className={styles.text}>会议</p>
        <div className={styles.ellipse582}>
          <img
            src="../image/mfkjmw5k-9ntjmpw.svg"
            className={styles.presentation01}
          />
        </div>
      </div>
      <div className={styles.autoWrapper3}>
        <p className={styles.text}>发帖</p>
        <div className={styles.ellipse580}>
          <img src="../image/mfkjmw5k-wfuwwwn.svg" className={styles.bell01} />
        </div>
      </div>
    </div>
  );
}

export default Component;
