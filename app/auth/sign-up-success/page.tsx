import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function Page() {
    return (
        <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
            <div className="w-full max-w-sm">
                <div className="flex flex-col gap-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-2xl">가입해 주셔서 감사합니다</CardTitle>
                            <CardDescription>이메일을 확인해 주세요</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-muted-foreground">
                                확인 메일의 링크를 누르면 가입이 끝납니다. 메일이 보이지 않으면
                                스팸함도 확인해 주세요.
                            </p>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
