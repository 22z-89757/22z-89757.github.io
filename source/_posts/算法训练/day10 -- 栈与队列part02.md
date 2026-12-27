---
title: 算法训练day10 -- 栈与队列part02
date: 2026-07-09 22:00:00
tags: 
    - C#
    - 算法
categories: 
    - 日常算法训练记录
---

# day10 -- 栈与队列part02

### 150.逆波兰表达式求值

- 力扣题目链接：[150. 逆波兰表达式求值 - 力扣（LeetCode）](https://leetcode.cn/problems/evaluate-reverse-polish-notation/description/)
- 文章讲解：[150. 逆波兰表达式求值 | 栈 | 后缀表达式 | 代码随想录](https://programmercarl.com/0150.%E9%80%86%E6%B3%A2%E5%85%B0%E8%A1%A8%E8%BE%BE%E5%BC%8F%E6%B1%82%E5%80%BC.html)
- 视频讲解：[栈的最后表演！ | LeetCode：150. 逆波兰表达式求值_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1kd4y1o7on/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

---

```csharp
public class Solution {
    public int EvalRPN(string[] tokens) {
        int num;
        Stack<int> stack = new Stack<int>();
        foreach (string i in tokens){
            if (int.TryParse(i, out num)){
                stack.Push(num);
            }
            else{
                int num1 = stack.Pop();
                int num2 = stack.Pop();
                switch (i){
                    case "+":
                        stack.Push(num2 + num1);//注意数字顺序！(num2在前)
                        break;
                    case "-":
                        stack.Push(num2 - num1);
                        break;
                    case "*":
                        stack.Push(num2 * num1);
                        break;
                    case "/":
                        stack.Push(num2 / num1);
                        break;
                    default:
                        break;
                }
            }
        }
        return stack.Pop();
    }
}
```

### 239.滑动窗口最大值

- 力扣题目链接：[239. 滑动窗口最大值 - 力扣（LeetCode）](https://leetcode.cn/problems/sliding-window-maximum/description/)
- 文章链接：[单调队列模板题：滑动窗口最大值（力扣239） | 代码随想录](https://programmercarl.com/0239.%E6%BB%91%E5%8A%A8%E7%AA%97%E5%8F%A3%E6%9C%80%E5%A4%A7%E5%80%BC.html)
- 视频链接：[单调队列正式登场！| LeetCode：239. 滑动窗口最大值_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1XS4y1p7qj/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

---

使用**单调队列**：

单调队列维护队列中的元素的动画示例：

（单调队列维护一个值单调递减或递增的窗口，队首即最值，用双端队列实现）

![239.滑动窗口最大值](/assets/算法训练/239.滑动窗口最大值-20260419232752-2or64x6.gif)

在此题中的工作原理示例动画：

![239.滑动窗口最大值-2](/assets/算法训练/239.滑动窗口最大值-2-20260419232910-xm6v5ih.gif)

```csharp
class myDequeue{ //实现一个符合题意的单调队列
    private LinkedList<int> linkedList = new LinkedList<int>();

    public void Enqueue(int n){
        while(linkedList.Count > 0 && linkedList.Last.Value < n){
            linkedList.RemoveLast();
        }
        linkedList.AddLast(n);
    }

    public int Max(){
        return linkedList.First.Value;
    }

    public void Dequeue(int n){
        if(linkedList.First.Value == n){
            linkedList.RemoveFirst();
        }   
    }
}
public class Solution {

    myDequeue window = new myDequeue();
    List<int> res = new List<int>();

    public int[] MaxSlidingWindow(int[] nums, int k) {
        for(int i = 0; i < k; i++){
            window.Enqueue(nums[i]);
        }
        res.Add(window.Max());
        for(int i = k; i < nums.Length; i++){
            window.Dequeue(nums[i-k]);
            window.Enqueue(nums[i]);
            res.Add(window.Max());
        }

        return res.ToArray();
    }
}
```

### 347.前K个高频元素

- 力扣题目链接：[347. 前 K 个高频元素 - 力扣（LeetCode）](https://leetcode.cn/problems/top-k-frequent-elements/description/)
- 文章讲解：[347.前 K 个高频元素 | 哈希表 | 小顶堆 | 优先级队列 | 代码随想录-全网最全算法数据结构刷题学习路线|图文+视频教程|免费开源](https://programmercarl.com/0347.%E5%89%8DK%E4%B8%AA%E9%AB%98%E9%A2%91%E5%85%83%E7%B4%A0.html#%E7%AE%97%E6%B3%95%E5%85%AC%E5%BC%80%E8%AF%BE)
- 视频讲解：[优先级队列正式登场！大顶堆、小顶堆该怎么用？| LeetCode：347.前 K 个高频元素_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1Xg41167Lz/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

---

```csharp
public class Solution {
    public int[] TopKFrequent(int[] nums, int k) {
        //使用哈希表计数
        Dictionary<int, int> dic = new();
        foreach (int i in nums){
            if (dic.ContainsKey(i)){
                dic[i]++;
            }
            else{
                dic.Add(i, 1);
            }
        }
        //使用优先队列把频率低的元素弹出
        PriorityQueue<int, int> pq = new();
        foreach (var i in dic){
            pq.Enqueue(i.Key, i.Value);
        }
        while(pq.Count > k){
            pq.Dequeue();
        }
        //转化为int数组
        int[] ans = new int[k];
        for (int i = 0; i < k; i++){
            ans[i] = pq.Dequeue();
        }
        return ans;
    }
}
```

PriorityQueue（**优先队列**）为小顶堆：

堆的底层是**完全二叉树，同时保证父子节点的顺序关系**

大顶堆--父节点为最大值节点

小顶堆--父节点为最小值节点

弹出的时候从父节点开始弹出

---

### 栈与队列的总结：[栈与队列总结篇 | 栈与队列 | 单调队列 | 优先级队列 | 代码随想录-全网最全算法数据结构刷题学习路线|图文+视频教程|免费开源](https://programmercarl.com/%E6%A0%88%E4%B8%8E%E9%98%9F%E5%88%97%E6%80%BB%E7%BB%93.html)
