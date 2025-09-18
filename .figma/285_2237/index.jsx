import React from 'react';

import styles from './index.module.scss';

const Component = () => {
  return (
    <div className={styles.barsStatusBarIPhoneL}>
      <p className={styles.a941}>9:41</p>
      <img
        src="../image/mfkrmfsw-01g2r8i.svg"
        className={styles.cellularConnection}
      />
      <img src="../image/mfkrmfsw-j7oxsj1.svg" className={styles.wifi} />
      <img src="../image/mfkrmfsw-2uxcdfj.svg" className={styles.battery} />
    </div>
  );
}

export default Component;
