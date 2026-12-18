import { NETWORK_ERROR } from "@/lib/auth/messages";

type FormState = { values: Record<string, string>; errors: { form?: string } };

/**
 * 폼 Server Action이 네트워크 오류로 실패해도 오류 화면으로 넘어가지 않게 감싼다.
 * 사용자가 입력한 값은 그대로 두고 안내 문구만 보여 준다.
 */
export function withNetworkFallback<S extends FormState>(
    action: (state: S, formData: FormData) => Promise<S>,
): (state: S, formData: FormData) => Promise<S> {
    return async (state, formData) => {
        try {
            return await action(state, formData);
        } catch (error) {
            // 리다이렉트는 오류가 아니다. 프레임워크가 처리하도록 그대로 다시 던진다.
            if (error instanceof Error && error.message === "NEXT_REDIRECT") throw error;
            const values = { ...state.values };
            for (const key of Object.keys(values)) {
                const entered = formData.get(key);
                if (typeof entered === "string") values[key] = entered;
            }
            return { ...state, values, errors: { form: NETWORK_ERROR } };
        }
    };
}
