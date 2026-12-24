import Swal from "sweetalert2";

const baseConfig = {
  buttonsStyling: false,
  customClass: {
    popup: "rounded-2xl border border-[#DCDFE5] p-6 font-sans text-[#192434] shadow-xl",
    title: "font-display text-xl font-bold text-[#192434]",
    htmlContainer: "text-sm text-[#414D5D]",
    confirmButton:
      "inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#18469E] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#12367C] transition cursor-pointer mx-1.5",
    cancelButton:
      "inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#EA1C24] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#D91B23] transition cursor-pointer mx-1.5",
    denyButton:
      "inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#DCDFE5] bg-white px-6 py-2.5 text-sm font-medium text-[#414D5D] hover:bg-[#F9FAFB] transition cursor-pointer mx-1.5",
  },
};

export function showSuccessAlert(title: string, text?: string) {
  return Swal.fire({
    ...baseConfig,
    icon: "success",
    iconColor: "#15803D",
    title,
    text,
    confirmButtonText: "Selesai",
  });
}

export function showErrorAlert(title: string, text?: string) {
  return Swal.fire({
    ...baseConfig,
    icon: "error",
    iconColor: "#EA1C24",
    title,
    text,
    confirmButtonText: "Tutup",
  });
}

export async function showConfirmAlert(options: {
  title: string;
  text: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
}): Promise<boolean> {
  const result = await Swal.fire({
    ...baseConfig,
    icon: options.destructive ? "warning" : "question",
    iconColor: options.destructive ? "#EA1C24" : "#18469E",
    title: options.title,
    text: options.text,
    showCancelButton: true,
    reverseButtons: true,
    confirmButtonText: options.confirmText ?? "Ya, Lanjutkan",
    cancelButtonText: options.cancelText ?? "Batal",
    customClass: {
      ...baseConfig.customClass,
      confirmButton: options.destructive
        ? "inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#EA1C24] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#D91B23] transition cursor-pointer mx-1.5"
        : baseConfig.customClass.confirmButton,
      cancelButton:
        "inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#DCDFE5] bg-white px-6 py-2.5 text-sm font-medium text-[#414D5D] hover:bg-[#F9FAFB] transition cursor-pointer mx-1.5",
    },
  });

  return result.isConfirmed;
}
