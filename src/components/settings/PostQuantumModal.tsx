import React, {
  memo, useCallback, useEffect, useRef, useState,
} from '../../lib/teact/teact';
import { getActions, withGlobal } from '../../global';

import type { TeactNode } from '../../lib/teact/teact';

import { ANIMATED_STICKER_BIG_SIZE_PX } from '../../config';
import { callApiWithThrow } from '../../api';
import buildClassName from '../../util/buildClassName';
import { copyTextToClipboard } from '../../util/clipboard';
import useLang from '../../hooks/useLang';
import useLastCallback from '../../hooks/useLastCallback';

import { selectCanRegisterPostQuantumKeys } from '../../global/selectors';
import { ANIMATED_STICKERS_PATHS } from '../ui/helpers/animatedAssets';

import AnimatedIconWithPreview from '../ui/AnimatedIconWithPreview';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import PasswordForm from '../ui/PasswordForm';

import modalStyles from '../ui/Modal.module.scss';
import styles from './PostQuantumModal.module.scss';

export enum PQ_STEPS {
  password = 0,
  generating,
  confirm,
  success,
}

interface OwnProps {
  isOpen: boolean;
  onClose: VoidFunction;
  isInsideModal?: boolean;
}

interface StateProps {
  currentAccountId: string;
  canRegisterPostQuantumKeys: boolean;
}

interface ModalData {
  mlDsa44HashHex: string;
  slhDsaHashHex: string;
  fee: bigint;
  amount: bigint;
  transactionHash: string;
  error: string;
}

const INITIAL_DATA: ModalData = {
  mlDsa44HashHex: '',
  slhDsaHashHex: '',
  fee: 0n,
  amount: 0n,
  transactionHash: '',
  error: '',
};

function PostQuantumModal({
  isOpen,
  onClose,
  currentAccountId,
  canRegisterPostQuantumKeys,
}: OwnProps & StateProps) {
  const { showNotification } = getActions();

  const lang = useLang();

  const [data, setData] = useState<ModalData>(INITIAL_DATA);
  const [currentStep, setCurrentStep] = useState<PQ_STEPS>(PQ_STEPS.password);
  const [isGenerating, setIsGenerating] = useState(false);

  // Store password after Step 1 validation for use in Step 2 submission
  const [enteredPassword, setEnteredPassword] = useState<string>('');
  const previousStepRef = useRef<PQ_STEPS>(PQ_STEPS.password);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setData(INITIAL_DATA);
      setCurrentStep(PQ_STEPS.password);
      setEnteredPassword('');
      previousStepRef.current = PQ_STEPS.password;
      setIsGenerating(false);
    }
  }, [isOpen]);

  const handlePasswordSubmit = useLastCallback(async (password: string) => {
    setEnteredPassword(password);
    setIsGenerating(true);
    setData((prev: ModalData) => ({ ...prev, error: '' }));

    try {
      const result = await callApiWithThrow(
        'preparePostQuantumRegistration',
        currentAccountId,
        password,
      );

      if (result) {
        setData((prev: ModalData) => ({
          ...prev,
          mlDsa44HashHex: result.mlDsa44HashHex,
          slhDsaHashHex: result.slhDsaHashHex,
          fee: result.fee,
          amount: result.amount,
        }));
        previousStepRef.current = PQ_STEPS.generating;
        setCurrentStep(PQ_STEPS.confirm);
      }
    } catch (err: any) {
      setData((prev: ModalData) => ({
        ...prev,
        error: err.message || 'Failed to prepare registration',
      }));
    } finally {
      setIsGenerating(false);
    }
  });

  const handleConfirm = useLastCallback(async () => {
    setIsGenerating(true);
    setData((prev: ModalData) => ({ ...prev, error: '' }));

    try {
      const result = await callApiWithThrow(
        'submitPostQuantumRegistration',
        currentAccountId,
        enteredPassword,
        data.mlDsa44HashHex,
        data.slhDsaHashHex,
      );

      if (result) {
        setData((prev: ModalData) => ({
          ...prev,
          transactionHash: result.transactionHash,
        }));
        previousStepRef.current = PQ_STEPS.confirm;
        setCurrentStep(PQ_STEPS.success);
      }
    } catch (err: any) {
      setData((prev: ModalData) => ({
        ...prev,
        error: err.message || 'Failed to submit registration',
      }));
    } finally {
      setIsGenerating(false);
    }
  });

  const handleClose = useLastCallback(() => {
    onClose();
  });

  const handleCopyHash = useLastCallback((hash: string, label: string) => {
    void copyTextToClipboard(hash);
    showNotification({ message: label, icon: 'icon-copy' });
  });

  if (!canRegisterPostQuantumKeys) {
    return undefined;
  }

  function renderContent(): TeactNode {
    switch (currentStep) {
      case PQ_STEPS.password:
        return renderPasswordStep();
      case PQ_STEPS.generating:
        return renderGeneratingStep();
      case PQ_STEPS.confirm:
        return renderConfirmStep();
      case PQ_STEPS.success:
        return renderSuccessStep();
      default:
        return undefined;
    }
  }

  function renderPasswordStep(): TeactNode {
    return (
      <div className={buildClassName(modalStyles.transitionContent, styles.stepContent)}>
        <div className={styles.header}>
          <Button
            isRound
            className={modalStyles.closeButton}
            ariaLabel={lang('Close')}
            onClick={handleClose}
          >
            <i className={buildClassName(modalStyles.closeIcon, 'icon-close')} aria-hidden />
          </Button>
          <span className={styles.title}>{lang('Post-Quantum Keys')}</span>
        </div>
        <AnimatedIconWithPreview
          tgsUrl={ANIMATED_STICKERS_PATHS.guard}
          previewUrl={ANIMATED_STICKERS_PATHS.guardPreview}
          play
          size={ANIMATED_STICKER_BIG_SIZE_PX}
          nonInteractive
          noLoop={false}
          className={styles.sticker}
        />
        <p className={styles.description}>
          {lang('Post-Quantum Keys Description')}
        </p>
        <PasswordForm
          isActive
          isLoading={isGenerating}
          submitLabel={lang('Continue')}
          placeholder={lang('Enter your password')}
          onCancel={handleClose}
          onSubmit={handlePasswordSubmit}
          onUpdate={() => {}}
          error={data.error}
        />
      </div>
    );
  }

  function renderGeneratingStep(): TeactNode {
    return (
      <div className={buildClassName(modalStyles.transitionContent, styles.stepContent)}>
        <div className={styles.header}>
          <Button
            isRound
            className={modalStyles.closeButton}
            ariaLabel={lang('Close')}
            onClick={handleClose}
          >
            <i className={buildClassName(modalStyles.closeIcon, 'icon-close')} aria-hidden />
          </Button>
          <span className={styles.title}>{lang('Post-Quantum Keys')}</span>
        </div>
        <AnimatedIconWithPreview
          tgsUrl={ANIMATED_STICKERS_PATHS.guard}
          previewUrl={ANIMATED_STICKERS_PATHS.guardPreview}
          play
          size={ANIMATED_STICKER_BIG_SIZE_PX}
          nonInteractive
          noLoop={false}
          className={styles.sticker}
        />
        <div className={styles.generating}>
          <i className={buildClassName('icon-spinner', styles.spinner)} aria-hidden />
          <span>{lang('Post-Quantum Modal:generating')}</span>
        </div>
      </div>
    );
  }

  function renderConfirmStep(): TeactNode {
    const { mlDsa44HashHex, slhDsaHashHex, fee, amount } = data;

    return (
      <div className={buildClassName(modalStyles.transitionContent, styles.stepContent, styles.confirmStep)}>
        <div className={styles.header}>
          <Button
            isRound
            className={modalStyles.closeButton}
            ariaLabel={lang('Close')}
            onClick={handleClose}
          >
            <i className={buildClassName(modalStyles.closeIcon, 'icon-close')} aria-hidden />
          </Button>
          <span className={styles.title}>{lang('Post-Quantum Keys')}</span>
        </div>
        <AnimatedIconWithPreview
          tgsUrl={ANIMATED_STICKERS_PATHS.guard}
          previewUrl={ANIMATED_STICKERS_PATHS.guardPreview}
          play
          size={ANIMATED_STICKER_BIG_SIZE_PX}
          nonInteractive
          noLoop={false}
          className={styles.sticker}
        />
        <div className={styles.hashSection}>
          <div className={styles.hashBlock}>
            <div className={styles.hashLabel}>{lang('Post-Quantum Modal:mlDsa44Hash')}</div>
            <div className={styles.hashValueContainer}>
              <code className={styles.hashValue}>{mlDsa44HashHex}</code>
              <button
                type="button"
                className={styles.copyButton}
                onClick={() => handleCopyHash(mlDsa44HashHex, lang('Post-Quantum Modal:copyHash'))}
                aria-label={lang('Post-Quantum Modal:copyHash')}
              >
                <i className="icon-copy" aria-hidden />
              </button>
            </div>
          </div>
          <div className={styles.hashBlock}>
            <div className={styles.hashLabel}>{lang('Post-Quantum Modal:slhDsaHash')}</div>
            <div className={styles.hashValueContainer}>
              <code className={styles.hashValue}>{slhDsaHashHex}</code>
              <button
                type="button"
                className={styles.copyButton}
                onClick={() => handleCopyHash(slhDsaHashHex, lang('Post-Quantum Modal:copyHash'))}
                aria-label={lang('Post-Quantum Modal:copyHash')}
              >
                <i className="icon-copy" aria-hidden />
              </button>
            </div>
          </div>
        </div>
        <div className={styles.txInfo}>
          <div className={styles.txInfoRow}>
            <span>{lang('Post-Quantum Modal:recipient')}</span>
            <span className={styles.txInfoValue}>{lang('Post-Quantum Modal:recipient_value')}</span>
          </div>
          <div className={styles.txInfoRow}>
            <span>{lang('Post-Quantum Modal:amount')}</span>
            <span className={styles.txInfoValue}>{formatTon(amount)} TON</span>
          </div>
          <div className={styles.txInfoRow}>
            <span>{lang('Post-Quantum Modal:fee')}</span>
            <span className={styles.txInfoValue}>{formatTon(fee)} TON</span>
          </div>
        </div>
        {data.error && (
          <div className={styles.error}>{data.error}</div>
        )}
        <div className={buildClassName(modalStyles.buttons, styles.buttons)}>
          <Button
            className={modalStyles.button}
            onClick={() => setCurrentStep(previousStepRef.current)}
          >
            {lang('Cancel')}
          </Button>
          <Button
            isPrimary
            className={modalStyles.button}
            isDisabled={isGenerating}
            onClick={handleConfirm}
          >
            {isGenerating ? '...' : lang('Post-Quantum Modal:confirmAndSend')}
          </Button>
        </div>
      </div>
    );
  }

  function renderSuccessStep(): TeactNode {
    return (
      <div className={buildClassName(modalStyles.transitionContent, styles.stepContent)}>
        <div className={styles.header}>
          <Button
            isRound
            className={modalStyles.closeButton}
            ariaLabel={lang('Close')}
            onClick={handleClose}
          >
            <i className={buildClassName(modalStyles.closeIcon, 'icon-close')} aria-hidden />
          </Button>
          <span className={styles.title}>{lang('Post-Quantum Keys')}</span>
        </div>
        <AnimatedIconWithPreview
          tgsUrl={ANIMATED_STICKERS_PATHS.yeee}
          previewUrl={ANIMATED_STICKERS_PATHS.yeeePreview}
          play
          size={ANIMATED_STICKER_BIG_SIZE_PX}
          nonInteractive
          noLoop={false}
          className={styles.sticker}
        />
        <p className={styles.successText}>
          {lang('Post-Quantum Modal:success')}
        </p>
        <div className={buildClassName(modalStyles.buttons, styles.buttons)}>
          <Button
            isPrimary
            className={modalStyles.button}
            onClick={handleClose}
          >
            {lang('Close')}
          </Button>
        </div>
      </div>
    );
  }

  function formatTon(nanoton: bigint): string {
    const whole = nanoton / 1_000_000_000n;
    const frac = nanoton % 1_000_000_000n;
    const fracStr = frac.toString().padStart(9, '0');
    return `${whole}.${fracStr.slice(0, 3)}`;
  }

  return (
    <Modal
      isOpen={isOpen}
      isCompact
      onClose={handleClose}
    >
      {renderContent()}
    </Modal>
  );
}

export default memo(withGlobal<OwnProps>((global): StateProps => {
  return {
    currentAccountId: global.currentAccountId!,
    canRegisterPostQuantumKeys: selectCanRegisterPostQuantumKeys(global),
  };
})(PostQuantumModal));
