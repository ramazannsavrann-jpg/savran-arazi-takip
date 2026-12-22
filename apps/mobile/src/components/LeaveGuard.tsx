import { tr } from '@savran/i18n';
import { useNavigation, usePreventRemove } from 'expo-router';
import { useEffect, useState, type RefObject } from 'react';
import { ConfirmDialog } from './Overlay';

/** Yazılanlar kaydedilmeden Geri'ye basılırsa sorar. saving: kaydediliyor/kaydedildi — o çıkışta sorulmaz. */
export function LeaveGuard({ dirty, saving }: { dirty: boolean; saving: RefObject<boolean> }) {
  const navigation = useNavigation();
  const [pending, setPending] = useState<object | null>(null);
  /** Çıkışa izin verildi: önce engel kalkar, sonra bekleyen gezinme yapılır (engel dururken yapılırsa yine sorar). */
  const [leaveOk, setLeaveOk] = useState(false);
  usePreventRemove(dirty && !leaveOk, ({ data }) => {
    setPending(data.action);
    if (saving.current) setLeaveOk(true);
  });
  useEffect(() => {
    if (leaveOk && pending) navigation.dispatch(pending as never);
  }, [leaveOk, pending, navigation]);
  return (
    <ConfirmDialog
      visible={!!pending && !leaveOk}
      title={tr.common.leaveTitle}
      text={tr.common.leaveText}
      confirm={tr.common.leaveYes}
      cancel={tr.common.leaveNo}
      stay
      onConfirm={() => setLeaveOk(true)}
      onCancel={() => setPending(null)}
    />
  );
}
